
const app = require('./app');
// const PORT = 9002;
const PORT = 2002;

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});

// app.listen(PORT, '0.0.0.0', () => {
//   console.log(`Server is running at http://0.0.0.0:${PORT}`);
// });
