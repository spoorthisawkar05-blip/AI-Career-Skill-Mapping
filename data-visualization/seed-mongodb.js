const { MongoClient } = require("mongodb");
const fs = require("fs");

const uri = "mongodb://127.0.0.1:27017";
const client = new MongoClient(uri);

async function main() {
    try {
        const data = JSON.parse(
            fs.readFileSync("./data/sample-data.json", "utf8")
        );

        await client.connect();

        const db = client.db("CareerSkillMapping");
        const collection = db.collection("student_profiles");

        await collection.replaceOne(
            { "student.name": data.student.name },
            data,
            { upsert: true }
        );

        console.log("MongoDB connected successfully!");
        console.log("Student data saved successfully!");
        console.log("Database: CareerSkillMapping");
        console.log("Collection: student_profiles");

    } catch (error) {
        console.error("Error:", error.message);
    } finally {
        await client.close();
    }
}

main();
