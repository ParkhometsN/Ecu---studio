//! Read-only ELM327 transport. No arbitrary commands or ECU write operations are exposed.
use serde::Serialize;
use serialport::{SerialPort, SerialPortType};
use std::{collections::BTreeMap, io::ErrorKind, sync::Mutex, time::{Duration, Instant}};
static CONNECTION: Mutex<()> = Mutex::new(());
#[derive(Serialize)]
pub struct PortInfo { path: String, label: String }
#[derive(Serialize)]
pub struct VehicleReading { adapter:String, adapter_voltage:Option<f64>, protocol:String, vin:Option<String>, responders:Vec<String>, warnings:Vec<String>, ecus:Vec<EcuReading> }
#[derive(Serialize, Debug)]
pub struct EcuReading { address:String, rpm:Option<f64>, coolant:Option<f64>, voltage:Option<f64>, odometer:Option<f64>, load:Option<f64>, intake:Option<f64>, throttle:Option<f64>, airflow:Option<f64>, mil:Option<bool>, stored:Option<Vec<String>>, pending:Option<Vec<String>>, permanent:Option<Vec<String>>, warnings:Vec<String> }
fn allowed_command(command:&str)->bool {
 ["ATZ","ATI","ATRV","ATE0","ATL0","ATS1","ATH1","ATSP0","ATCAF1","ATDPN","0100","0120","0140","0160","0180","01A0","0101","0104","0105","010C","010F","0110","0111","0142","01A6","0902","03","07","0A"].contains(&command)
}
#[tauri::command]
pub fn list_obd_ports() -> Result<Vec<PortInfo>,String> {
 let mut ports:Vec<_> = serialport::available_ports().map_err(|e| e.to_string())?.into_iter()
 .filter(|p| (matches!(&p.port_type, SerialPortType::UsbPort(_)) || p.port_name.to_lowercase().contains("usb")) && !p.port_name.contains("Bluetooth") && (!cfg!(target_os="macos") || p.port_name.starts_with("/dev/cu.")))
 .map(|p| {let label=match p.port_type {SerialPortType::UsbPort(u)=>format!("{} · {}",u.product.unwrap_or_else(||"USB Serial".into()),p.port_name),_=>p.port_name.clone()};PortInfo{path:p.port_name,label}}).collect();
 ports.sort_by(|a,b|a.path.cmp(&b.path)); Ok(ports)
}
fn exchange(port:&mut dyn SerialPort, command:&str, seconds:u64)->Result<String,String>{
 // Fixed allowlist: adapter configuration and read-only OBD requests only.
 if !allowed_command(command){return Err("Команда не разрешена".into())}
 port.write_all(format!("{}\r",command).as_bytes()).map_err(|e|format!("Ошибка USB: {e}"))?;
 let deadline=Instant::now()+Duration::from_secs(seconds); let mut result=Vec::new();let mut buffer=[0u8;256];
 while Instant::now()<deadline {match port.read(&mut buffer){Ok(n)=>{result.extend_from_slice(&buffer[..n]);if result.len()>32768{return Err("Некорректный ответ адаптера".into())}if result.contains(&b'>'){return Ok(String::from_utf8_lossy(&result).replace('>',""))}},Err(e) if e.kind()==ErrorKind::TimedOut=>{},Err(e)=>return Err(format!("Соединение прервано: {e}"))}}
 Err("Адаптер не ответил вовремя. Проверьте USB-порт, скорость и питание от OBD2.".into())
}
// ISO-TP reassembly per responder. A missing/out-of-order frame invalidates that response.
fn payloads(raw:&str)->BTreeMap<String,Vec<u8>> {
 let mut completed=BTreeMap::new();let mut pending:BTreeMap<String,(usize,u8,Vec<u8>)>=BTreeMap::new();
 for line in raw.split(['\r','\n']) {let parts:Vec<_>=line.split_whitespace().collect();if parts.len()<3{continue}
 let (id,start)=if parts[0].len()==3 && u16::from_str_radix(parts[0],16).is_ok_and(|id|id<=0x7ff){(parts[0].to_uppercase(),1)}else if parts[0].len()==8 && parts[0].starts_with("18DA"){(parts[0].to_uppercase(),1)}else if parts.len()>6 && parts[0]=="18" && parts[1]=="DA" { (parts[..4].join(""),4) }else{continue};
 let bytes:Option<Vec<u8>>=parts[start..].iter().map(|s|if s.len()==2 {u8::from_str_radix(s,16).ok()}else{None}).collect();let Some(bytes)=bytes else{continue};let Some(&pci)=bytes.first() else{continue};
 match pci>>4 {0=>{let len=(pci&15)as usize;if len>0 && len<=7 && bytes.len()>len{completed.insert(id,bytes[1..=len].to_vec());}},1=>{if bytes.len()<3{continue}let len=((pci as usize&15)<<8)|bytes[1]as usize;if (8..=4095).contains(&len){pending.insert(id,(len,1,bytes[2..].to_vec()));}},2=>{if let Some((len,seq,data))=pending.get_mut(&id){if pci&15!=*seq{pending.remove(&id);continue}*seq=(*seq+1)&15;data.extend_from_slice(&bytes[1..]);if data.len()>=*len {completed.insert(id.clone(),data[..*len].to_vec());pending.remove(&id);}}},_=>{}}
 }
 completed
}
fn read_vin(raw:&str)->Option<String>{
 let vins:std::collections::BTreeSet<_>=payloads(raw).values().filter_map(|p|{if p.len()!=20 || p[..3]!=[0x49,0x02,0x01]{return None}let v=&p[3..];if v.iter().all(|c|c.is_ascii_digit() || (c.is_ascii_uppercase() && !b"IOQ".contains(c))){String::from_utf8(v.to_vec()).ok()}else{None}}).collect();
 if vins.len()==1{vins.into_iter().next()}else{None}
}
fn connect(port_name:String,baud:u32)->Result<VehicleReading,String>{
 let _guard=CONNECTION.try_lock().map_err(|_|"Подключение уже проверяется")?;
 if ![9600,38400,115200].contains(&baud){return Err("Неподдерживаемая скорость".into())}
 if !list_obd_ports()?.iter().any(|p|p.path==port_name){return Err("Порт исчез. Обновите список устройств.".into())}
 let mut port=serialport::new(&port_name,baud).timeout(Duration::from_millis(200)).open().map_err(|e|format!("Не удалось открыть порт: {e}"))?;
 port.clear(serialport::ClearBuffer::All).map_err(|e|e.to_string())?;
 exchange(&mut *port,"ATZ",5)?;
 let adapter=exchange(&mut *port,"ATI",3)?.split(['\r','\n']).map(str::trim).find(|l|l.contains("ELM327")).ok_or("Устройство не подтвердило ELM327. Проверьте порт и скорость.")?.to_string();
 for cmd in ["ATE0","ATL0","ATS1","ATH1","ATSP0","ATCAF1"] {if !exchange(&mut *port,cmd,3)?.contains("OK"){return Err(format!("Адаптер не поддержал настройку {cmd}"))}}
 let discovery=exchange(&mut *port,"0100",15)?;
 let protocol_raw=exchange(&mut *port,"ATDPN",3)?;
 let protocol_id=protocol_raw.trim().trim_start_matches('A');
 let protocol=match protocol_id {"6"=>"ISO 15765-4 CAN · 11 bit / 500 kbit/s","7"=>"ISO 15765-4 CAN · 29 bit / 500 kbit/s","8"=>"ISO 15765-4 CAN · 11 bit / 250 kbit/s","9"=>"ISO 15765-4 CAN · 29 bit / 250 kbit/s",_=>return Err("Нет подтверждённого CAN-подключения. Включите зажигание. Эта версия поддерживает чтение VIN через ISO 15765-4; K-Line/J1850 пока не поддерживаются.".into())}.to_string();
 let responders:Vec<_>=payloads(&discovery).into_iter().filter(|(_,p)|p.len()==6 && p[..2]==[0x41,0x00]).map(|(id,_)|id).collect();
 if responders.is_empty(){return Err("ELM327 найден, но автомобиль не ответил на OBD-запрос. Проверьте зажигание, кабель и совместимость.".into())}
 let mut warnings=vec!["Обнаружены только блоки, ответившие на стандартный OBD-запрос. ABS, SRS и BCM требуют отдельных профилей.".into()];
 let vin=read_vin(&exchange(&mut *port,"0902",10)?);
 if vin.is_none(){warnings.push("VIN не подтверждён: ответ отсутствует, неполный или VIN разных блоков расходятся. Модель не определена.".into())}
 let adapter_voltage=read_voltage(&exchange(&mut *port,"ATRV",3)?);
 let ecus=read_samples(&discovery, |command|exchange(&mut *port,command,5))?;
 Ok(VehicleReading{adapter,adapter_voltage,protocol,vin,responders,warnings,ecus})
}

fn read_voltage(raw:&str)->Option<f64>{
 let values:Vec<_>=raw.split(['\r','\n']).filter_map(|line|line.trim().strip_suffix('V').and_then(|v|v.trim().parse::<f64>().ok()).filter(|v|v.is_finite() && (0.0..=30.0).contains(v))).collect();
 if values.len()==1{Some(values[0])}else{None}
}
// SAE J1979 supported-PID bitmap. The most significant bit is base + 1.
fn supports(masks:&BTreeMap<u8,u32>,pid:u8)->bool {
 if pid==0{return false} let base=((pid-1)/32)*32;
 masks.get(&base).is_some_and(|mask|mask & (1u32 << (32-(pid-base))) != 0)
}
fn pid_data(payload:&[u8],pid:u8,len:usize)->Option<&[u8]> {
 if payload.len()==len+2 && payload[..2]==[0x41,pid]{Some(&payload[2..])}else{None}
}
fn parameter(payload:&[u8],pid:u8)->Option<f64>{
 match pid {
 0x05|0x0f=>Some(f64::from(pid_data(payload,pid,1)?[0])-40.0),
 0x04|0x11=>Some(f64::from(pid_data(payload,pid,1)?[0])*100.0/255.0),
 0x10=>{let d=pid_data(payload,pid,2)?;Some(f64::from(u16::from_be_bytes([d[0],d[1]]))/100.0)},
 0x0c|0x42=>{let d=pid_data(payload,pid,2)?;Some(f64::from(u16::from_be_bytes([d[0],d[1]]))/if pid==0x0c{4.0}else{1000.0})},
 0xa6=>{let d=pid_data(payload,pid,4)?;Some(f64::from(u32::from_be_bytes(d.try_into().ok()?))/10.0)},
 _=>None }
}
// CAN mode 03/07 carries a code-count byte after its response service ID.
fn dtcs(payload:&[u8],service:u8)->Option<Vec<String>>{
 if payload.len()<2 || payload[0]!=service+0x40{return None}
 let end=2+usize::from(payload[1])*2;
 if end>payload.len() || payload[end..].iter().any(|b|*b!=0){return None}
 let mut codes=Vec::new();
 for pair in payload[2..end].chunks_exact(2){let code=u16::from_be_bytes([pair[0],pair[1]]);if code==0{return None}
 let group=match code>>14{0=>'P',1=>'C',2=>'B',_=>'U'};
 codes.push(format!("{group}{:01X}{:03X}",(code>>12)&3,code&0xfff));}
 Some(codes)
}
fn read_samples(discovery:&str,mut query:impl FnMut(&str)->Result<String,String>)->Result<Vec<EcuReading>,String>{
 let mut capabilities:BTreeMap<String,BTreeMap<u8,u32>>=BTreeMap::new();
 for (id,p) in payloads(discovery){if let Some(d)=pid_data(&p,0,4){capabilities.insert(id,BTreeMap::from([(0,u32::from_be_bytes(d.try_into().unwrap()))]));}}
 // Continue only when at least one responding ECU advertises the next bitmap.

 for base in [0x20u8,0x40,0x60,0x80,0xa0]{
  let eligible:Vec<_>=capabilities.iter().filter(|(_,m)|supports(m,base)).map(|(id,_)|id.clone()).collect();
  if eligible.is_empty(){break}
  let page=query(&format!("01{base:02X}"))?;
  for (id,p) in payloads(&page){if eligible.contains(&id){if let Some(d)=pid_data(&p,base,4){capabilities.get_mut(&id).unwrap().insert(base,u32::from_be_bytes(d.try_into().unwrap()));}}}
 }
 let mut result:BTreeMap<_,_>=capabilities.keys().map(|id|(id.clone(),EcuReading{address:id.clone(),rpm:None,coolant:None,voltage:None,odometer:None,load:None,intake:None,throttle:None,airflow:None,mil:None,stored:None,pending:None,permanent:None,warnings:vec![]})).collect();
 for pid in [0x01u8,0x04,0x05,0x0c,0x0f,0x10,0x11,0x42,0xa6] {
  if !capabilities.values().any(|m|supports(m,pid)){continue}
  let responses=payloads(&query(&format!("01{pid:02X}"))?);
  for (id,r) in &mut result {if !supports(&capabilities[id],pid){r.warnings.push(format!("Параметр {pid:02X}: поддержка не подтверждена картой PID этого блока"));continue}
   let value=responses.get(id).and_then(|p|parameter(p,pid));
   match pid {0x01=>r.mil=responses.get(id).and_then(|p|pid_data(p,pid,4)).map(|d|d[0]&0x80!=0),0x04=>r.load=value,0x0f=>r.intake=value,0x10=>r.airflow=value,0x11=>r.throttle=value,0x05=>r.coolant=value,0x0c=>r.rpm=value,0x42=>r.voltage=value,0xa6=>r.odometer=value,_=>{}}
   if (pid==1 && r.mil.is_none()) || (pid!=1 && value.is_none()){r.warnings.push(format!("Параметр {pid:02X}: нет корректного ответа"));}
  }
 }
 for service in [3u8,7,10]{let responses=payloads(&query(&format!("{service:02X}"))?);
  for (id,r) in &mut result {let codes=responses.get(id).and_then(|p|dtcs(p,service));
   if codes.is_none(){r.warnings.push(format!("DTC mode {service:02X}: не получены. Это не означает отсутствие ошибок."));}
   if service==3{r.stored=codes}else if service==7{r.pending=codes}else{r.permanent=codes}
  }
 }
 Ok(result.into_values().collect())
}

#[tauri::command]
pub async fn identify_vehicle(port:String,baud:u32)->Result<VehicleReading,String>{
 tauri::async_runtime::spawn_blocking(move||connect(port,baud)).await.map_err(|e|e.to_string())?
}
#[cfg(test)]
mod tests {
 use super::*;
 const VIN:&str="7E8 10 14 49 02 01 31 44 34\r7E8 21 47 50 30 30 52 35 35\r7E8 22 42 31 32 33 34 35 36\r";
 #[test]fn can_vin(){assert_eq!(read_vin(VIN).as_deref(),Some("1D4GP00R55B123456"));}
 #[test]fn reject_missing_frame(){assert_eq!(read_vin("7E8 10 14 49 02 01 31 44 34\r7E8 22 42 31 32 33 34 35 36"),None);}
 #[test]fn reject_reordered_frames(){assert_eq!(read_vin(&VIN.replace("7E8 21","7E8 23")),None);}
 #[test]fn interleaved_responders(){let raw=VIN.replace("7E8 21","7E9 06 41 00 BE 3E B8 11\r7E8 21");assert_eq!(read_vin(&raw).as_deref(),Some("1D4GP00R55B123456"));assert_eq!(payloads(&raw).len(),2);}
 #[test]fn reject_conflicting_vins(){let other=VIN.replace("7E8","7E9").replace("35 36","35 37");assert_eq!(read_vin(&format!("{VIN}{other}")),None);}
 #[test]fn can_29_bit(){assert_eq!(read_vin(&VIN.replace("7E8","18 DA F1 10")).as_deref(),Some("1D4GP00R55B123456"));}
 #[test]fn single_frame(){assert_eq!(payloads("SEARCHING...\r7E8 06 41 00 BE 3E B8 11 00\r").get("7E8"),Some(&vec![0x41,0,0xbe,0x3e,0xb8,0x11]));}
 #[test]fn malformed_response(){assert!(payloads("NO DATA\r0100\r7E8 06 41 00\rBUS ERROR").is_empty());}
}

#[cfg(test)]
mod reading_tests {
 use super::*;
 #[test]fn parameter_scaling_and_wrong_pid(){
  assert_eq!(parameter(&[0x41,0x0c,0x1a,0xf8],0x0c),Some(1726.0));
  assert_eq!(parameter(&[0x41,5,127],5),Some(87.0));
  assert_eq!(parameter(&[0x41,0x42,0x37,0x78],0x42),Some(14.2));
  assert_eq!(parameter(&[0x41,0xa6,0,0x12,0xd6,0x87],0xa6),Some(123456.7));
  assert_eq!(parameter(&[0x41,5,127],0x0c),None);
  assert_eq!(parameter(&[0x41,0xa6,0,0],0xa6),None);
 }
 #[test]fn engine_parameters_decode_and_reject_truncation(){
  assert_eq!(parameter(&[0x41,0x04,255],0x04),Some(100.0));
  assert_eq!(parameter(&[0x41,0x11,0],0x11),Some(0.0));
  assert_eq!(parameter(&[0x41,0x0f,60],0x0f),Some(20.0));
  assert_eq!(parameter(&[0x41,0x10,1,244],0x10),Some(5.0));
  assert_eq!(parameter(&[0x41,0x10,1],0x10),None);
 }
 #[test]fn adapter_voltage_is_not_ecu_voltage(){
  assert_eq!(read_voltage("ATRV\r12.6V\r"),Some(12.6));
  for raw in ["?", "NO DATA", "NaNV", "infV", "-1V", "31V", "12.6V\r13.0V"] {assert_eq!(read_voltage(raw),None);}
  assert_eq!(dtcs(&[0x4a,1,4,0x20],10),Some(vec!["P0420".into()]));
 }
 #[test]fn no_write_commands(){for c in ["04","2EF190","1101","2701","3101","ATSH7E0","01A6\r04"]{assert!(!allowed_command(c))}assert!(allowed_command("01A6"));}
 #[test]fn dtc_count_and_categories(){
  assert_eq!(dtcs(&[0x43,2,3,1,4,0x20],3),Some(vec!["P0301".into(),"P0420".into()]));
  assert_eq!(dtcs(&[0x47,1,0xc1,0x23],7),Some(vec!["U0123".into()]));
  assert_eq!(dtcs(&[0x43,0],3),Some(vec![]));
  assert_eq!(dtcs(&[0x43,2,3,1],3),None);
  assert_eq!(dtcs(&[0x43,0,3,1],3),None);
  assert_eq!(dtcs(&[0x7f,3,0x11],3),None);
 }
 #[test]fn supported_parameters_only_and_ecu_isolation(){
  let mut requests=Vec::new();
  let r=read_samples("7E8 06 41 00 80 10 00 00\r7E9 06 41 00 00 00 00 00",|cmd|{requests.push(cmd.to_string());Ok(match cmd{
   "0101"=>"7E8 06 41 01 80 00 00 00", "010C"=>"7E8 04 41 0C 1A F8", "03"=>"7E8 06 43 02 03 01 04 20\r7E9 02 43 00", "07"=>"7E8 02 47 00", "0A"=>"7E8 02 4A 00", _=>panic!("Unexpected query {cmd}")}.into())}).unwrap();
  assert_eq!(requests,vec!["0101","010C","03","07","0A"]);assert_eq!(r[0].rpm,Some(1726.0));assert_eq!(r[0].mil,Some(true));assert_eq!(r[0].stored.as_ref().unwrap().len(),2);
  assert_eq!(r[1].rpm,None);assert_eq!(r[1].stored,Some(vec![]));assert_eq!(r[1].pending,None);assert!(!r[1].warnings.is_empty());
 }
 #[test]fn odometer_requires_full_supported_pid_chain(){
  let r=read_samples("7E8 06 41 00 00 00 00 01",|cmd|Ok(match cmd{
   "0120"=>"7E8 06 41 20 00 00 00 01", "0140"=>"7E8 06 41 40 00 00 00 01", "0160"=>"7E8 06 41 60 00 00 00 01", "0180"=>"7E8 06 41 80 00 00 00 01", "01A0"=>"7E8 06 41 A0 04 00 00 00", "01A6"=>"7E8 06 41 A6 00 12 D6 87", "03"|"07"|"0A"=>"NO DATA", _=>panic!("Unexpected query {cmd}")}.into())).unwrap();
  assert_eq!(r[0].odometer,Some(123456.7));assert_eq!(r[0].stored,None);
 }
 #[test]fn timeout_aborts_instead_of_consuming_stale_response(){assert!(read_samples("7E8 06 41 00 00 00 00 00",|_|Err("timeout".into())).is_err());}
 #[test]fn missing_parameter_is_not_zero(){
  let r=read_samples("7E8 06 41 00 00 10 00 00",|_|Ok("NO DATA".into())).unwrap();assert_eq!(r[0].rpm,None);assert_eq!(r[0].stored,None);assert_eq!(r[0].pending,None);
 }
}
