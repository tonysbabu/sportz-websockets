import {Router} from 'express';
import {createMatchSchema, listMatchesQuerySchema} from "../validation/matches.js";
import {db} from "../db/db.js";
import {matches} from "../db/schema.js";
import {getMatchStatus} from "../utils/match-status.js";
import {desc} from "drizzle-orm";
import app from "express/lib/application.js";

const MAX_LIMIT = 100;

const matchesRouter = Router();

matchesRouter.get('/', async (req, res) => {
  const parsed = listMatchesQuerySchema.safeParse(req.query);

    const limit = Math.min(parsed.data.limit ?? 50, MAX_LIMIT)


    if(!parsed.success) {
    return res.status(400).json({ error:'Invalid query parameters', details: parsed.error.issues});
  }



  try {
    const data = await db.select().from(matches).orderBy(desc(matches.createdAt)).limit(limit);

   return res.status(200).json(data);


  } catch(e) {
   return res.status(500).json({ error:'Internal server error', details: JSON.stringify(e)});
  }
});

matchesRouter.post('/create', async (req, res) => {

 const parsed =  createMatchSchema.safeParse(req.body);

  const {data: {startTime, endTime, homeScore, awayScore }} = parsed;


  if(!parsed.success) {
   res.status(400).send({ error:'Invalid match data', details: parsed.error.issues});
 }


 try {
   const [event] = await db.insert(matches).values({
     ...parsed.data,
     startTime: new Date(startTime),
     endTime: new Date(endTime),
     status: getMatchStatus(startTime, endTime),
     homeScore: homeScore ?? 0,
     awayScore: awayScore ?? 0
   }).returning();

   if(res.app.locals.broadcastMatchCreated) {
       res.app.locals.broadcastMatchCreated(event);
   }

   res.status(201).json({ data: event});

 } catch(e) {
   res.status(500).send({ error:'Internal server error', details: e});
 }
})

export default matchesRouter;