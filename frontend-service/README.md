# Multi-Doctor Hospital Queue Management System

A comprehensive real-time queue management system for hospitals supporting multiple doctors and concurrent patient consultations, built with Next.js, Node.js, Express, TypeScript, and Socket.io.

## 🏥 Features

### **Multi-Doctor Support**
- Multiple doctors can serve patients simultaneously
- Real-time doctor availability tracking
- Automatic patient assignment to available doctors
- Doctor specialization management

### **Real-time Dashboard**
- Live monitoring of all serving patients
- Beautiful dark-themed dashboard with real-time updates
- Service duration tracking
- Connection status indicators

### **Doctor Panel**
- Individual doctor login and patient management
- Prescription creation and printing
- Consultation completion workflow
- Patient history and notes

### **Queue Management**
- FIFO (First-In-First-Out) patient queuing
- Real-time queue updates across all clients
- Patient registration with contact information
- Queue statistics and analytics

## 🚀 System Architecture

- **Frontend**: Next.js 14 with TypeScript and Tailwind CSS
- **Backend**: Node.js with Express and TypeScript
- **Real-time Communication**: Socket.io for live updates
- **UI Components**: shadcn/ui for modern, accessible design
- **State Management**: Real-time synchronization via WebSockets

## 📱 Application Pages

1. **Main Queue Management** (`/`) - Patient registration and queue overview
2. **Live Dashboard** (`/dashboard`) - Real-time monitoring of all serving patients
3. **Doctor Panel** (`/doctor`) - Doctor interface for consultations and prescriptions

## 🛠 Setup Instructions

### Backend Setup

1. Navigate to the server directory:
\`\`\`bash
cd server
\`\`\`

2. Install dependencies:
\`\`\`bash
npm install
\`\`\`

3. Start the development server:
\`\`\`bash
npm run dev
\`\`\`

The backend server will run on `http://localhost:3001`

### Frontend Setup

1. In the root directory, install dependencies:
\`\`\`bash
npm install
\`\`\`

2. Start the Next.js development server:
\`\`\`bash
npm run dev
\`\`\`

The frontend will run on `http://localhost:3000`

## 💡 Usage Workflow

### For Staff (Queue Management)
1. Register new patients using the registration form
2. Monitor queue statistics and waiting patients
3. Assign patients to available doctors
4. Track all active consultations

### For Doctors
1. Access the doctor panel at `/doctor`
2. Select your doctor profile
3. Call next patient when ready
4. Complete consultation with prescription
5. Print prescription for patient

### For Monitoring
1. Use the live dashboard at `/dashboard` for real-time monitoring
2. View all currently serving patients
3. Monitor service durations and queue status
4. Track daily completion statistics

## 🔧 API Endpoints

- `GET /api/queue` - Get current queue state
- `GET /api/doctors` - Get all doctors
- `GET /api/serving` - Get currently serving patients
- `POST /api/patients` - Add new patient
- `POST /api/assign` - Assign patient to doctor
- `POST /api/complete` - Complete consultation

## 📡 Socket Events

- `queueUpdated` - Broadcast queue state changes
- `addPatient` - Add patient to queue
- `assignPatientToDoctor` - Assign patient to specific doctor
- `completeConsultation` - Complete patient consultation

## 🎨 Key Features

- **Responsive Design**: Works perfectly on desktop, tablet, and mobile
- **Real-time Updates**: Instant synchronization across all connected clients
- **Print Functionality**: Generate and print professional prescriptions
- **Connection Management**: Automatic reconnection and status indicators
- **Multi-doctor Support**: Handle multiple concurrent consultations
- **Beautiful UI**: Modern, professional interface with smooth animations

## 🔮 Future Enhancements

- Patient SMS notifications
- Appointment scheduling
- Electronic health records integration
- Analytics and reporting dashboard
- Multi-language support
- Mobile app for patients
