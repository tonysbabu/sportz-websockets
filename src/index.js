import express from 'express';
import matchesRouter from "./routes/matches.js";

const PORT = 8000;

const app = express();

app.use(express.json());

app.use('/matches', matchesRouter);

app.listen(PORT, () => console.log(`Listening on port ${PORT}`));
