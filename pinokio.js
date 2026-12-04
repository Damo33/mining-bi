module.exports = {
  version: "7.0",
  title: "Mining BI",
  description: "Tableau de bord exécutif pour les opérations minières : production, transport, coûts et rentabilité.",
  icon: "icon.svg",
  menu: async (kernel, info) => {
    const installed = info.exists("app/data/installed.json");
    const running = {
      install: info.running("install.js"),
      start: info.running("start.js"),
      update: info.running("update.js"),
      reset: info.running("reset.js")
    };
    if (running.install) {
      return [{ default: true, icon: "fa-solid fa-plug", text: "Installation", href: "install.js" }];
    }
    if (running.start) {
      const local = info.local("start.js");
      return local && local.url
        ? [{ default: true, icon: "fa-solid fa-rocket", text: "Ouvrir Mining BI", href: local.url }, { icon: "fa-solid fa-terminal", text: "Terminal", href: "start.js" }]
        : [{ default: true, icon: "fa-solid fa-terminal", text: "Démarrage", href: "start.js" }];
    }
    if (running.update || running.reset) {
      const script = running.update ? "update.js" : "reset.js";
      return [{ default: true, icon: "fa-solid fa-terminal", text: running.update ? "Mise à jour" : "Réinitialisation", href: script }];
    }
    const actions = installed
      ? [{ default: true, icon: "fa-solid fa-power-off", text: "Démarrer", href: "start.js" }, { icon: "fa-solid fa-plug", text: "Mettre à jour", href: "update.js" }, { icon: "fa-regular fa-circle-xmark", text: "Réinitialiser", href: "reset.js" }]
      : [{ default: true, icon: "fa-solid fa-plug", text: "Installer", href: "install.js" }];
    if (installed) actions.push({ icon: "fa-solid fa-plug", text: "Installer", href: "install.js" });
    return actions;
  }
}
