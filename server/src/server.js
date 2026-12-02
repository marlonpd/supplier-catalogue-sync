import { app } from './app.js';
import { connectDb } from './db.js';

const port = process.env.PORT || 3000;

await connectDb();

app.listen(port, () => {
  console.log(`API running on http://localhost:${port}`);
});
