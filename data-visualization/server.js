const express = require("express");
const { MongoClient } = require("mongodb");
const path = require("path");

const app = express();
const PORT = 3000;

const uri = "mongodb://127.0.0.1:27017";
const client = new MongoClient(uri);

app.use(express.static(__dirname));

async function startServer() {
    try {
        await client.connect();

        console.log("MongoDB connected successfully!");

        const db = client.db("CareerSkillMapping");
        const collection = db.collection("student_profiles");

        app.get("/api/student", async (req, res) => {
            try {
                const student = await collection.findOne(
                    {},
                    { projection: { _id: 0 } }
                );

                if (!student) {
                    return res.status(404).json({
                        error: "Student data not found"
                    });
                }

                res.json(student);
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        app.listen(PORT, () => {
            console.log(`Dashboard running at http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error("Server Error:", error.message);
    }
}

startServer();
