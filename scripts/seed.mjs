import { initializeApp } from 'firebase/app'
import { getFirestore, doc, setDoc, addDoc, collection, Timestamp } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: 'AIzaSyAGWRQ0W1AKrEWpcwn21O0eCjkGoS6aOTQ',
  authDomain: 'jamsuli-village.firebaseapp.com',
  projectId: 'jamsuli-village',
  storageBucket: 'jamsuli-village.firebasestorage.app',
  messagingSenderId: '207949964828',
  appId: '1:207949964828:web:7d9a0ceee5faf96ab921d9',
  measurementId: 'G-4YRMH1CQHG'
}

const app = initializeApp(firebaseConfig)
const db = getFirestore(app)

const families = [
  {
    id: 'FAM-001', head: 'Mohan Nayak', members: 5, mobile: '9876543210',
    headName: 'Mohan Nayak', familyId: '#SS-FAM-7220',
    tags: ['BPL', 'Nayak Clan'],
    address: 'San Satsole, Bahanada, Khunta, Mayurbhanj, Odisha',
    stats: { members: 5, male: 3, female: 2, avgAge: 28 },
    familyMembers: [
      { name: 'Mohan Nayak', initials: 'MN', role: 'Head', gender: 'Male', age: 45, marital: 'Married', education: '10th', occupation: 'Farmer' },
      { name: 'Sushila Nayak', initials: 'SN', role: 'Wife', gender: 'Female', age: 38, marital: 'Married', education: '8th', occupation: 'Housewife' },
      { name: 'Rahul Nayak', initials: 'RN', role: 'Son', gender: 'Male', age: 18, marital: 'Unmarried', education: '12th', occupation: 'Student' },
      { name: 'Priya Nayak', initials: 'PN', role: 'Daughter', gender: 'Female', age: 14, marital: 'Unmarried', education: '9th', occupation: 'Student' },
      { name: 'Amar Nayak', initials: 'AN', role: 'Father', gender: 'Male', age: 70, marital: 'Widowed', education: 'None', occupation: 'Retired' },
    ],
  },
  {
    id: 'FAM-002', head: 'Santosh Mahanta', members: 4, mobile: '9876543211',
    headName: 'Santosh Mahanta', familyId: '#SS-FAM-7221',
    tags: ['APL', 'Mahanta Clan'],
    address: 'San Satsole, Bahanada, Khunta, Mayurbhanj, Odisha',
    stats: { members: 4, male: 2, female: 2, avgAge: 32 },
    familyMembers: [
      { name: 'Santosh Mahanta', initials: 'SM', role: 'Head', gender: 'Male', age: 42, marital: 'Married', education: 'Graduate', occupation: 'Teacher' },
      { name: 'Rina Mahanta', initials: 'RM', role: 'Wife', gender: 'Female', age: 36, marital: 'Married', education: '12th', occupation: 'Housewife' },
      { name: 'Amit Mahanta', initials: 'AM', role: 'Son', gender: 'Male', age: 12, marital: 'Unmarried', education: '7th', occupation: 'Student' },
      { name: 'Sita Mahanta', initials: 'SM2', role: 'Mother', gender: 'Female', age: 65, marital: 'Widowed', education: 'None', occupation: 'Retired' },
    ],
  },
  {
    id: 'FAM-003', head: 'Prafulla Samal', members: 6, mobile: '9876543212',
    headName: 'Prafulla Samal', familyId: '#SS-FAM-7222',
    tags: ['BPL', 'Samal Clan'],
    address: 'San Satsole, Bahanada, Khunta, Mayurbhanj, Odisha',
    stats: { members: 6, male: 3, female: 3, avgAge: 24 },
    familyMembers: [
      { name: 'Prafulla Samal', initials: 'PS', role: 'Head', gender: 'Male', age: 50, marital: 'Married', education: '5th', occupation: 'Farmer' },
      { name: 'Laxmi Samal', initials: 'LS', role: 'Wife', gender: 'Female', age: 45, marital: 'Married', education: 'None', occupation: 'Housewife' },
      { name: 'Bikash Samal', initials: 'BS', role: 'Son', gender: 'Male', age: 22, marital: 'Unmarried', education: 'Graduate', occupation: 'Job Seeker' },
      { name: 'Aloka Samal', initials: 'AS', role: 'Daughter', gender: 'Female', age: 19, marital: 'Unmarried', education: '12th', occupation: 'Student' },
      { name: 'Tara Samal', initials: 'TS', role: 'Daughter', gender: 'Female', age: 12, marital: 'Unmarried', education: '7th', occupation: 'Student' },
      { name: 'Gopal Samal', initials: 'GS', role: 'Son', gender: 'Male', age: 8, marital: 'Unmarried', education: '3rd', occupation: 'Student' },
    ],
  },
  {
    id: 'FAM-004', head: 'Anita Behera', members: 3, mobile: '9876543213',
    headName: 'Anita Behera', familyId: '#SS-FAM-7223',
    tags: ['BPL', 'Single Mother', 'Behera Clan'],
    address: 'San Satsole, Bahanada, Khunta, Mayurbhanj, Odisha',
    stats: { members: 3, male: 0, female: 3, avgAge: 22 },
    familyMembers: [
      { name: 'Anita Behera', initials: 'AB', role: 'Head', gender: 'Female', age: 35, marital: 'Widowed', education: '8th', occupation: 'Daily Wage' },
      { name: 'Sunita Behera', initials: 'SB', role: 'Daughter', gender: 'Female', age: 14, marital: 'Unmarried', education: '9th', occupation: 'Student' },
      { name: 'Mina Behera', initials: 'MB', role: 'Mother', gender: 'Female', age: 60, marital: 'Widowed', education: 'None', occupation: 'Retired' },
    ],
  },
  {
    id: 'FAM-005', head: 'Bikash Das', members: 7, mobile: '9876543214',
    headName: 'Bikash Das', familyId: '#SS-FAM-7224',
    tags: ['APL', 'Das Clan'],
    address: 'San Satsole, Bahanada, Khunta, Mayurbhanj, Odisha',
    stats: { members: 7, male: 4, female: 3, avgAge: 27 },
    familyMembers: [
      { name: 'Bikash Das', initials: 'BD', role: 'Head', gender: 'Male', age: 48, marital: 'Married', education: '12th', occupation: 'Shop Owner' },
      { name: 'Purnima Das', initials: 'PD', role: 'Wife', gender: 'Female', age: 42, marital: 'Married', education: '10th', occupation: 'Housewife' },
      { name: 'Suman Das', initials: 'SD', role: 'Son', gender: 'Male', age: 22, marital: 'Unmarried', education: 'Graduate', occupation: 'Private Job' },
      { name: 'Rupa Das', initials: 'RD', role: 'Daughter', gender: 'Female', age: 19, marital: 'Unmarried', education: '12th', occupation: 'Student' },
      { name: 'Tinku Das', initials: 'TD', role: 'Son', gender: 'Male', age: 12, marital: 'Unmarried', education: '7th', occupation: 'Student' },
      { name: 'Raju Das', initials: 'RD2', role: 'Son', gender: 'Male', age: 8, marital: 'Unmarried', education: '3rd', occupation: 'Student' },
      { name: 'Maya Das', initials: 'MD', role: 'Mother', gender: 'Female', age: 70, marital: 'Widowed', education: 'None', occupation: 'Retired' },
    ],
  },
  {
    id: 'FAM-006', head: 'Saraswati Jena', members: 4, mobile: '9876543215',
    headName: 'Saraswati Jena', familyId: '#SS-FAM-7225',
    tags: ['APL', 'Jena Clan'],
    address: 'San Satsole, Bahanada, Khunta, Mayurbhanj, Odisha',
    stats: { members: 4, male: 2, female: 2, avgAge: 30 },
    familyMembers: [
      { name: 'Saraswati Jena', initials: 'SJ', role: 'Head', gender: 'Female', age: 40, marital: 'Married', education: 'Graduate', occupation: 'Teacher' },
      { name: 'Dwarika Jena', initials: 'DJ', role: 'Husband', gender: 'Male', age: 45, marital: 'Married', education: '12th', occupation: 'Farmer' },
      { name: 'Sumit Jena', initials: 'SJ2', role: 'Son', gender: 'Male', age: 16, marital: 'Unmarried', education: '11th', occupation: 'Student' },
      { name: 'Smita Jena', initials: 'SJ3', role: 'Daughter', gender: 'Female', age: 12, marital: 'Unmarried', education: '7th', occupation: 'Student' },
    ],
  },
  {
    id: 'FAM-007', head: 'Kishore Patra', members: 5, mobile: '9876543216',
    headName: 'Kishore Patra', familyId: '#SS-FAM-7226',
    tags: ['BPL', 'Patra Clan'],
    address: 'San Satsole, Bahanada, Khunta, Mayurbhanj, Odisha',
    stats: { members: 5, male: 3, female: 2, avgAge: 26 },
    familyMembers: [
      { name: 'Kishore Patra', initials: 'KP', role: 'Head', gender: 'Male', age: 38, marital: 'Married', education: '10th', occupation: 'Mason' },
      { name: 'Sukanti Patra', initials: 'SP', role: 'Wife', gender: 'Female', age: 34, marital: 'Married', education: '7th', occupation: 'Housewife' },
      { name: 'Jaga Patra', initials: 'JP', role: 'Son', gender: 'Male', age: 16, marital: 'Unmarried', education: '10th', occupation: 'Student' },
      { name: 'Ranu Patra', initials: 'RP', role: 'Daughter', gender: 'Female', age: 10, marital: 'Unmarried', education: '5th', occupation: 'Student' },
      { name: 'Babuli Patra', initials: 'BP', role: 'Father', gender: 'Male', age: 65, marital: 'Widowed', education: 'None', occupation: 'Retired' },
    ],
  },
  {
    id: 'FAM-008', head: 'Rekha Pradhan', members: 3, mobile: '9876543217',
    headName: 'Rekha Pradhan', familyId: '#SS-FAM-7227',
    tags: ['APL', 'Pradhan Clan'],
    address: 'San Satsole, Bahanada, Khunta, Mayurbhanj, Odisha',
    stats: { members: 3, male: 1, female: 2, avgAge: 35 },
    familyMembers: [
      { name: 'Rekha Pradhan', initials: 'RP2', role: 'Head', gender: 'Female', age: 39, marital: 'Married', education: 'Graduate', occupation: 'ASHA Worker' },
      { name: 'Manoj Pradhan', initials: 'MP', role: 'Husband', gender: 'Male', age: 42, marital: 'Married', education: '12th', occupation: 'Driver' },
      { name: 'Kajal Pradhan', initials: 'KP2', role: 'Daughter', gender: 'Female', age: 10, marital: 'Unmarried', education: '5th', occupation: 'Student' },
    ],
  },
]

async function seed() {
  for (const f of families) {
    const { id, ...data } = f
    await setDoc(doc(db, 'families', id), data)
    console.log(`Written: ${id} - ${data.headName}`)
  }
  await addDoc(collection(db, 'notifications'), {
    title: 'Important Announcement',
    message: 'Government Medical & Health Camp scheduled this Saturday at the local Primary School Grounds. All residents are requested to attend.',
    author: 'Admin',
    date: Timestamp.fromDate(new Date())
  })
  console.log('Seed notification added')
  console.log('Done seeding!')
}

seed().catch(console.error)
