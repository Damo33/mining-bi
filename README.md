# MINING BI

[![Install with Pinokio](https://badges.pinokio.co/install.svg)](https://pinokio.co/resolve?url=https://github.com/Damo33/mining-bi)

MINING BI est un tableau de bord local de pilotage des opérations minières. Ce premier MVP présente une vue exécutive avec production, transport, chiffre d’affaires, OPEX et EBITDA estimé. L’interface et les explications sont en français.

> Les chiffres affichés au premier lancement sont fictifs et servent uniquement à la démonstration. Ils ne décrivent aucune entreprise ou mine réelle. Aucun prix de minerai n’est publié sans source de cotation vérifiée.

## Démarrer avec Pinokio

1. Ouvrez ce projet dans Pinokio.
2. Cliquez sur **Installer**. L’application utilise le Node.js déjà fourni par Pinokio et n’installe aucun paquet externe.
3. Cliquez sur **Démarrer**. Pinokio ouvre automatiquement le tableau de bord lorsque le serveur local est prêt.
4. Utilisez **Importer des données** pour charger un fichier CSV; les données restent sur cet ordinateur.

Les actions **Mettre à jour** et **Réinitialiser** sont aussi accessibles dans le menu. Une mise à jour utilise le dépôt Git configuré, s’il y en a un. La réinitialisation efface les fichiers CSV importés et le marqueur d’installation; les données de démonstration restent dans le code.

## Import CSV

Le fichier doit contenir une ligne d’en-tête et les colonnes ci-dessous. Le séparateur peut être une virgule, un point-virgule ou une tabulation.

```csv
date,site,production_t,transported_t,revenue_usd,opex_usd
2026-12-01,Sangaredi,72400,69800,1885000,1210000
```

Les montants sont interprétés comme USD et les volumes comme tonnes. La période sélectionnée filtre les lignes importées selon leur date. L’import courant remplace le précédent. Les fichiers sont stockés dans `app/data/`, ignoré par Git.

## API locale

Le serveur écoute uniquement sur `127.0.0.1` et le port choisi par Pinokio. Remplacez `4173` dans les exemples ci-dessous par le port affiché dans le terminal Pinokio. Il n’y a pas de compte utilisateur ni d’accès distant intégré. La route de santé est `GET /api/health`.

- `GET /api/v1/dashboard` retourne la source (`demo` ou `import`), les lignes chargées et l’horodatage de l’import.
- `POST /api/v1/import` accepte `{ "rows": [...] }`. Chaque ligne doit contenir `date`, `site`, `production_t`, `transported_t`, `revenue_usd` et `opex_usd`.
- `DELETE /api/v1/import` efface l’import et rétablit la source de démonstration.

Exemple JavaScript :

```js
const dashboard = await fetch("http://127.0.0.1:4173/api/v1/dashboard").then(r => r.json());
console.log(dashboard.source, dashboard.rows);

await fetch("http://127.0.0.1:4173/api/v1/import", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ rows: [{
    date: "2026-12-01", site: "Sangaredi", production_t: 72400,
    transported_t: 69800, revenue_usd: 1885000, opex_usd: 1210000
  }] })
});
```

Exemple Python :

```python
import requests

base = "http://127.0.0.1:4173/api/v1"
dashboard = requests.get(f"{base}/dashboard").json()
print(dashboard["source"], dashboard["rows"])

requests.post(f"{base}/import", json={"rows": [{
    "date": "2026-12-01", "site": "Sangaredi", "production_t": 72400,
    "transported_t": 69800, "revenue_usd": 1885000, "opex_usd": 1210000
}]})
```

Exemple cURL :

```sh
curl http://127.0.0.1:4173/api/v1/dashboard
curl -X POST http://127.0.0.1:4173/api/v1/import \
  -H "Content-Type: application/json" \
  -d '{"rows":[{"date":"2026-12-01","site":"Sangaredi","production_t":72400,"transported_t":69800,"revenue_usd":1885000,"opex_usd":1210000}]}'
curl -X DELETE http://127.0.0.1:4173/api/v1/import
```

Les résultats financiers sont des calculs indicatifs (`revenus − OPEX`) et ne remplacent pas une comptabilité analytique validée. La section Analyste local explique ces calculs à partir des seules données chargées; elle n’appelle pas un modèle d’IA.

## Structure

- `app/` contient l’application web et son serveur Node.js sans dépendances externes.
- Les scripts Pinokio à la racine gèrent l’installation, le démarrage, la mise à jour et la réinitialisation.
