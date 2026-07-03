require('dotenv').config();
const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');

const app = express();
app.use(express.json()); // To parse JSON bodies

const port = process.env.PORT || 3000;

// Initialize Sequelize
const sequelize = new Sequelize(
  process.env.DB_NAME || 'exercise3',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '',
  {
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: false, // Turn off logging for cleaner output
  }
);

// --- Q1: Define the 3 models and their properties ---

const Student = sequelize.define('Student', {
  name: {
    type: DataTypes.STRING,
    allowNull: false
  }
});

const Class = sequelize.define('Class', {
  name: {
    type: DataTypes.STRING,
    allowNull: false
  }
});

const AttendanceRecord = sequelize.define('AttendanceRecord', {
  date: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('Present', 'Absent', 'Late'),
    defaultValue: 'Present'
  }
});

// --- Q2: Define the relationships between the 3 tables ---
Student.hasMany(AttendanceRecord);
AttendanceRecord.belongsTo(Student);

Class.hasMany(AttendanceRecord);
AttendanceRecord.belongsTo(Class);


// --- Initialize DB and Create Sample Data ---
async function initDB() {
  try {
    await sequelize.sync({ force: true });
    console.log("Database synchronized.");

    const student1 = await Student.create({ name: 'Alice' });
    const student2 = await Student.create({ name: 'Bob' });
    
    const class1 = await Class.create({ name: 'Backend Dev' });
    const class2 = await Class.create({ name: 'Frontend Dev' });

    // Add some sample attendance
    await AttendanceRecord.bulkCreate([
      { date: '2025-06-16', status: 'Present', StudentId: student1.id, ClassId: class1.id },
      { date: '2025-06-16', status: 'Absent', StudentId: student2.id, ClassId: class1.id },
    ]);

    console.log("Sample data initialized.");
  } catch (error) {
    console.error("Failed to initialize database:", error.message);
  }
}

initDB();

// --- Q3 & Q4: REST API for Attendance System ---

// POST /attendance?studentId=1&date=2025-06-17
app.post('/attendance', async (req, res) => {
  try {
    const { studentId, date } = req.query;
    const { classId, status } = req.body;

    if (!studentId || !date) {
      return res.status(400).json({ error: 'studentId and date query parameters are required' });
    }
    
    const targetClassId = classId || 1; 

    const [record, created] = await AttendanceRecord.findOrCreate({
      where: { StudentId: studentId, ClassId: targetClassId, date: date },
      defaults: { status: status || 'Present' }
    });

    if (!created) {
      record.status = status || 'Present';
      await record.save();
    }

    res.json({ message: 'Attendance marked successfully', record });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /attendance?studentId=1&date=2025-06-17
app.get('/attendance', async (req, res) => {
  try {
    const { studentId, date } = req.query;

    if (!studentId || !date) {
      return res.status(400).json({ error: 'studentId and date query parameters are required' });
    }

    const records = await AttendanceRecord.findAll({
      where: { StudentId: studentId, date: date },
      include: [Class]
    });

    res.json(records);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /classes/:id/attendance
app.get('/classes/:id/attendance', async (req, res) => {
  try {
    const classId = req.params.id;

    const records = await AttendanceRecord.findAll({
      where: { ClassId: classId },
      include: [Student]
    });

    res.json(records);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /students/:id/attendance
app.get('/students/:id/attendance', async (req, res) => {
  try {
    const studentId = req.params.id;

    const records = await AttendanceRecord.findAll({
      where: { StudentId: studentId },
      include: [Class]
    });

    const summary = {
      totalClasses: records.length,
      present: records.filter(r => r.status === 'Present').length,
      absent: records.filter(r => r.status === 'Absent').length,
      late: records.filter(r => r.status === 'Late').length,
      records: records
    };

    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
