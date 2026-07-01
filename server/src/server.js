// Startup entry point: reads the port and starts listening.
// The application itself is defined in app.js.

import app from './app.js';

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Pizza server listening on port ${PORT}`);
});
