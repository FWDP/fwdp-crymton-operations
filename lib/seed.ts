import { type BusinessData, type Directory, type Project, type Order, type Bill } from './domain'
const series = <T>(count: number, get: (i: number) => T) => Array.from({ length: count }, (_, i) => get(i))
const date = (month: number, day: number) => `2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
const clientNames = ['Aster Commercial Properties','Harborpoint Retail Group','Luntian Business Parks','Sierra Pacific Holdings','Mabini Suites','Northgate Logistics','Cedarstone Residences','Pacific Crest Offices']
const locations = ['Makati', 'Taguig', 'Pasig', 'Quezon City', 'Mandaluyong', 'Alabang', 'Parañaque', 'Manila']
const scopes = ['FDAS Preventive Maintenance','Fire Alarm System Installation','Smoke Detector Replacement','Electrical System Upgrade','Equipment Installation','Building Safety System Inspection','Emergency System Maintenance']
const materials = ['Smoke detector','Heat detector','Manual pull station','Addressable module','Fire alarm cable','Conduit','Junction box','Sounder strobe','Backup battery','Mounting bracket']
function directory(prefix: string, count: number, category: string, names: string[]): Directory[] {
  return series(count, i => ({
    id: `${prefix}-${i+1}`, name: names[i] || `${names[i % names.length]} ${i+1}`,
    category, contact: ['Alex Reyes','Sam Garcia','Kai Santos','Dani Cruz'][i%4], location: locations[i%8], status: 'Active',
  }))
}
export function demo(): BusinessData {
  const clients = directory('CLI',8,'Commercial client',clientNames)
  const suppliers = directory('SUP',12,'Materials supplier',['Tamaraw Electrical Supply','Archipelago Safety Systems','Bayan Industrial Trading','Luzon Controls & Supply'])
  const projects = series<Project>(20, i => ({
    id: `PRJ-${String(101+i)}`, name: `${['Harborpoint','Aster Tower','Luntian Plaza','Sierra Center','Mabini Suites','Northgate Hub','Cedarstone','Pacific Crest'][i%8]} – ${scopes[i%7]}`,
    client: clients[i%8].id, location: locations[i%8], scope: scopes[i%7], reference: `CPO-26-${1001+i}`,
    manager: ['Alex Reyes','Sam Garcia','Kai Santos','Dani Cruz'][i%4], contract: 380000 + 32500*i,
    start: date(6+i%5,4+i%16), due: date(10+i%3,6+i%20), progress: i%5===2 ? 100 : i%5===3 ? 0 : 22+(i*7)%74,
    status: (['Ongoing','Ongoing','Completed','Scheduled','On Hold'] as const)[i%5], priority: i%4===0 ? 'High' : 'Normal',
  }))
  const inventory = series(40,i => ({
    id: `SKU-${1001+i}`, name: materials[i%10] + (i >= 10 ? ` · Series ${Math.floor(i/10)+1}` : ''),
    category: ['Fire Detection','Electrical','Installation Supplies','Safety Equipment'][Math.floor(i/10)],
    unit: i%10===4 ? 'Roll' : 'Piece', stock: i%9===0 ? 4 : 25+3*i, minimum: 10, cost: 145+92*i, location: 'Main warehouse',
  }))
  const orders = series<Order>(20,i => ({
    id: `PO-${701+i}`, name: `Materials procurement ${701+i}`, project: projects[i].id, supplier: suppliers[i%12].id,
    date: date(6+i%6,5+i%20), due: date(11+i%2,6+i%20),
    status: (['Pending Approval','Partially Received','Issued','Draft','Received'] as const)[i%5],
    lines: [{ item: inventory[i].id, quantity: 20, cost: inventory[i].cost, received: i%5===1 ? 8 : i%5===4 ? 20 : 0 }],
  }))
  const billing = series<Bill>(30,i => ({
    id: `INV-${301+i}`, name: i<20 ? 'Initial progress billing' : 'Second progress billing',
    project: projects[i%20].id, date: date(6+i%6,3+i%20), due: date(10+i%3,5+i%20),
    amount: 76000+4200*i, retention: 7600+420*i, released: 0, tax: 1520+84*i, paid: i%4===0 ? 0 : 28000+1400*i,
    type: i%7===0 ? 'Down payment' : 'Progress billing', status: 'Issued',
  }))
  const equipment = directory('EQ',15,'Equipment',['Insulation tester','Lift platform','Cable puller','Safety harness kit','Thermal camera']).map((row,i) => ({ ...row, status: i%5===1 ? 'In Use' : i%5===3 ? 'In Maintenance' : 'Available', project: i%5===1 ? projects[i].id : '' }))
  const vehicles = directory('VEH',5,'Fleet vehicle',['Service van','Utility pickup','Crew shuttle']).map((row,i) => ({ ...row, status: i===2 ? 'In Maintenance' : 'Available', due: date(11+i%2,12+i), registration: date(11+i%2,17+i), plate: 'DEMO '+(4700+i), mileage: 12500+i*2300 }))
  return {
    clients, suppliers, projects, inventory, orders, billing, equipment, vehicles,
    subcontractors: directory('SUB',8,'Installation services',['Metro Field Works','Balangay Technical Services','Narra Electric','Mosaic Facilities']),
    personnel: directory('EMP',10,'Field operations',['Alex Reyes','Sam Garcia','Kai Santos','Dani Cruz']),
    users: directory('USR',10,'Operations Staff',['Alex Reyes','Sam Garcia','Kai Santos','Dani Cruz']).map((row,i) => ({ ...row, category: ['Administrator','Management','Operations Staff','Finance Staff'][i%4] })),
    maintenance: series(12, i => ({ id: `MNT-${i+1}`, name: `Preventive service · ${i%3===0 ? vehicles[i%5].name : equipment[i].name}`, category: i%3===0 ? 'Vehicle' : 'Equipment', asset: i%3===0 ? vehicles[i%5].id : equipment[i].id, contact: 'Facilities team', location: 'Main depot', status: i%4===0 ? 'Completed' : 'Scheduled', due: date(11+i%2,5+i), amount: 1500+i*300 })),
    milestones: projects.slice(0,8).map(p => ({ id: `MS-${p.id}`, name: 'Site mobilization', category: 'Mobilization', contact: p.manager, location: p.location, project: p.id, status: 'Completed', due: p.start })),
    documents: [], trips: [], assignments: series(8,i=>({id:'ASN-'+(i+1),name:'Installation package '+(i+1),category:'Site works',contact:'SUB-'+(i+1),location:projects[i].location,status:i%3===0?'Completed':'In Progress',project:projects[i].id,amount:45000+i*2500,due:projects[i].due})),
    expenses: series(50,i => ({
      id: `EXP-${501+i}`, project: projects[i%20].id, date: date(6+i%6,2+i%20),
      name: ['Site labor','Site travel','Specialist installation','Field supplies','Sales commission'][i%5], category: ['Labor','Transport','Subcontractor','Materials','Commission'][i%5], amount: 4500+i*620,
    })),
    movements: orders.flatMap(o => o.lines.filter(l => l.received).map(l => ({
      id: `MOV-${o.id}`, name: 'Supplier delivery', type: 'Receipt' as const, order: o.id, project: o.project, item: l.item,
      date: o.date, quantity: l.received, cost: l.cost, reference: `DR-${o.id}`,
    }))),
    activity: projects.slice(0,5).map(p => ({ id: `ACT-${p.id}`, name: p.name, date: p.start, route: 'projects', record: p.id, verb: 'project-created' })),
  }
}
