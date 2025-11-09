const express = require("express");
const { ApolloServer } = require("@apollo/server");
const { expressMiddleware } = require("@apollo/server/express4");
const mongoose = require("mongoose");
require("dotenv").config();
const Student = require("./models/Student");
const Course = require("./models/Course");

const typeDefs = gql`
  type Student {
    id: ID!
    name: String!
    email: String!
    age: Int!
    major: String
    courses: [Course!]!
  }

  type Course {
    id: ID!
    title: String!
    code: String!
    credits: Int!
    instructor: String!
    students: [Student!]!
  }

  type Query {
    getAllStudents: [Student!]!
    getStudent(id: ID!): Student
    getAllCourses: [Course!]!
    getCourse(id: ID!): Course
    searchStudentsByMajor(major: String!): [Student!]!
  }

  type Mutation {
    addStudent(
      name: String!
      email: String!
      age: Int!
      major: String
    ): Student!
    updateStudent(
      id: ID!
      name: String
      email: String
      age: Int
      major: String
    ): Student
    deleteStudent(id: ID!): Boolean!

    addCourse(
      title: String!
      code: String!
      credits: Int!
      instructor: String!
    ): Course!
    updateCourse(
      id: ID!
      title: String
      code: String
      credits: Int
      instructor: String
    ): Course
    deleteCourse(id: ID!): Boolean!
  }
`;

const resolvers = {
  Query: {
    getAllStudents: async () => await Student.find().populate("courses"),

    getStudent: async (_, { id }) =>
      await Student.findById(id).populate("courses"),

    getAllCourses: async () => await Course.find().populate("students"),

    getCourse: async (_, { id }) =>
      await Course.findById(id).populate("students"),

    searchStudentsByMajor: async (_, { major }) =>
      await Student.find({
        major: new RegExp("^" + major + "$", "i"),
      }).populate("courses"),
  },

  Mutation: {
    addStudent: async (_, { name, email, age, major }) => {
      const student = await Student.create({ name, email, age, major });
      return await student.populate("courses");
    },

    updateStudent: async (_, { id, name, email, age, major }) => {
      const update = {};
      if (name !== undefined) update.name = name;
      if (email !== undefined) update.email = email;
      if (age !== undefined) update.age = age;
      if (major !== undefined) update.major = major;
      const student = await Student.findByIdAndUpdate(id, update, {
        new: true,
      }).populate("courses");
      return student;
    },

    deleteStudent: async (_, { id }) => {
      const student = await Student.findByIdAndDelete(id);
      if (!student) return false;
      await Course.updateMany(
        { students: student._id },
        { $pull: { students: student._id } }
      );
      return true;
    },

    addCourse: async (_, { title, code, credits, instructor }) => {
      const course = await Course.create({ title, code, credits, instructor });
      return await course.populate("students");
    },

    updateCourse: async (_, { id, title, code, credits, instructor }) => {
      const update = {};

      if (title !== undefined) update.title = title;
      if (code !== undefined) update.code = code;
      if (credits !== undefined) update.credits = credits;
      if (instructor !== undefined) update.instructor = instructor;

      const course = await Course.findByIdAndUpdate(id, update, {
        new: true,
      }).populate("students");
      return course;
    },

    deleteCourse: async (_, { id }) => {
      const course = await Course.findByIdAndDelete(id);

      if (!course) return false;
      await Student.updateMany(
        { courses: course._id },
        { $pull: { courses: course._id } }
      );
      return true;
    },
  },
};

async function start() {
  const app = express();
  const MONGO_URI = process.env.MONGO_URI;

  if (!MONGO_URI) {
    throw new Error("MONGO_URI is not defined in .env file");
  }

  await mongoose.connect(MONGO_URI);
  console.log("Connected to MongoDB");

  const server = new ApolloServer({ typeDefs, resolvers });
  await server.start();
  
  app.use(express.json());
  app.use("/graphql", expressMiddleware(server));

  app.listen(4000, () => {
    console.log(`Server running at http://localhost:4000/graphql`);
  });
}

start().catch(console.error);
