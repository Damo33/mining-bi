module.exports = {
  run: [
    {
      method: "shell.run",
      params: {
        path: "app",
        message: ["node server.js --reset"]
      }
    },
    {
      method: "notify",
      params: {
        html: "Les données importées ont été effacées. Réinstallez Mining BI avant de le relancer."
      }
    }
  ]
}
