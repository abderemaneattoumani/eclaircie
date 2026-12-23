# Éclaircie

La météo sous le vrai ciel de votre ville. Faites glisser la journée : le soleil se déplace, la nuit tombe, la pluie arrive.

**[Ouvrir Éclaircie](https://abderemaneattoumani.github.io/eclaircie/)**

## Ce que l'application fait

- Une phrase dit l'essentiel : « La pluie s'arrête vers 14 h. »
- Le ciel est calculé, pas filmé : la position du soleil vient de l'heure et du lieu, les nuages et la pluie viennent des mesures.
- Dix jours de prévisions, et huit mesures expliquées avec des mots simples.
- Français ou anglais, °C ou °F, téléphone ou ordinateur. Les dernières mesures restent lisibles sans connexion.

## Ce que ce projet m'a appris

La première version (2024) avait une clé d'accès écrite dans le code, visible par tous. J'ai refait l'application avec un service qui n'en demande pas : [Open-Meteo](https://open-meteo.com/). Il n'y a plus de secret à voler.

- La position est arrondie au kilomètre avant d'être envoyée, et rien d'autre n'est transmis.
- La page ne peut parler qu'aux trois adresses d'Open-Meteo.
- Toutes les mesures reçues sont contrôlées avant d'être affichées.

## Comment c'est fait

JavaScript sans bibliothèque et WebGL pour le ciel. `js/moteur.js` contient les règles, `js/ciel.js` le dessin, `js/page.js` l'affichage.

```
node --test tests/moteur.test.mjs
node tests/page.test.mjs <adresse de playwright-core>
```

Mesures : Open-Meteo.com, licence CC BY 4.0. Code sous licence MIT.
