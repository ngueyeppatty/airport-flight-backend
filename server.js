// Create an Express application
app.use(express.json());
app.use(require("cors")());


// Connect to MongoDB and start server
const startServer = async () => {
    
        await connectDB();

        // Define the port
const PORT = process.env.PORT ||5000;

// Start the server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
    };
// First API route
app.get("/", (req, res) => {
    res.send("Airport Flight Scheduler API is running!");
});


startServer();

