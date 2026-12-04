module.exports = {
  run: [
    {
      method: "shell.run",
      params: {
        path: "app",
        message: ["node server.js --install"]
      }
    },
    {
      method: "notify",
      params: {
        html: "Mining BI est installé. Cliquez sur Start pour ouvrir le tableau de bord."
      }
    }
  ]
}
