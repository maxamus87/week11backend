const express = require("express")

const app = express()

app.use(express.json())

app.get("/", (req, res) => {
    res.send("Hello Class")
})

const students =[
    {id: 1, name: "Matt", grade: "A" },
    {id: 2, name: "Max", grade: "A"},
    {id: 3, name: "Mark", grade: "A"},
    {id: 4, name: "Maddie", grade: "A"},
    {id: 5, name: "Maggie", grade: "A"}
]

// Get all students
app.get("/students", (req, res) => {
    res.json(students)
})

//Get a single student by ID
app.get("/students/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const student = students.find(s => s.id === id)

    if (!student) {
        console.log(id)
        return res.status(404).json({message: "Student not found for ID"})
    }
    res.json(students)
})

//Post Request - Add a new student
app.post("/students", (req, res) => {
    const { name, grade } = req.body;

    if (!name || !grade) {
        return res.status(400).json({message: "Name and grade are required"})
    }

    const newStudent = {
        id: students.length + 1,
        name, 
        grade
    }

    students.push(newStudent)
    res.status(201).json(newStudent)
})

// Put - update a student by ID
app.put("/students/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const {name, grade} = req.body

    const studentIndex = students.findIndex(s => s.id === id)

    if (studentIndex === -1) {
        return res.status(404).json({ message: "Student not found"})
    }

    if (!name || !grade) {
        return res.status(400).json({ message: "Name and grade are required"})
    }
    students[studentIndex] ={ ...students[studentIndex], name, grade}
    res.json(students[studentIndex])
})

app.listen(5000, () => {
    console.log("server is running")
})