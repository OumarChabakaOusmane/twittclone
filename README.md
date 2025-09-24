# TwittClone - MVP

Un mini-clone de Twitter (microblogging) en architecture MVC avec backend Node.js/Express/MongoDB et frontend React via CDN + Bootstrap.

## Fonctionnalités du MVP

- Authentification: inscription, connexion, me
- Posts: créer (280 caractères), lister (desc), supprimer ses propres posts
- Likes: liker / retirer un like, compteur de likes
- Profils: page de profil en lecture seule
- Flux global: tous les posts de tous les utilisateurs

## API

- POST /api/auth/register
- POST /api/auth/login
- GET  /api/auth/me
- GET  /api/posts
- POST /api/posts
- DELETE /api/posts/:id
- POST /api/posts/:id/like
- DELETE /api/posts/:id/like
- GET  /api/users/:username

## Démarrage

1. Prérequis: Node 18+, MongoDB en local ou Atlas.
2. Installer les dépendances:

```bash
npm install
```

3. Configurer l'environnement:

```bash
cp .env.example .env
# Éditer .env si nécessaire (PORT, MONGODB_URI, JWT_SECRET)
```

4. Lancer le serveur en dev:

```bash
npm run dev
```

Le serveur démarre sur http://localhost:4000 et sert le frontend statique depuis `public/`.

## Notes techniques

- Hash de mot de passe avec bcryptjs
- JWT (expiration: 7j)
- Mongoose (modèles: User, Post, Like)
- CORS activé (utile si vous servez le frontend ailleurs)
- Frontend sans build: React + Bootstrap via CDN

## Structure

```
src/
  config/db.js
  controllers/
    auth.controller.js
    post.controller.js
    user.controller.js
  middleware/
    auth.js
    optionalAuth.js
  models/
    User.js
    Post.js
    Like.js
  routes/
    auth.routes.js
    post.routes.js
    user.routes.js
public/
  index.html
  app.js
server.js
```

## Critères d'acceptation couverts

- Un utilisateur peut créer un compte et se connecter
- Un utilisateur connecté peut créer et supprimer ses posts
- Tous les posts sont visibles par tous
- N'importe quel utilisateur connecté peut liker un post
- Les likes sont comptés et affichés
- Déconnexion via la barre de navigation

## Sécurité / Production

- Mettre un `JWT_SECRET` robuste dans `.env`
- Configurer CORS selon vos besoins
- Ajouter rate limiting/helmet si mise en prod

## Stories Prioritaires pour le MVP

- Épique 1 : Authentification
  - En tant qu'invité, je peux m'inscrire avec un email et un mot de passe pour créer un compte
  - En tant qu'utilisateur inscrit, je peux me connecter pour accéder à l'application
  - En tant qu'utilisateur connecté, je peux me déconnecter pour sécuriser ma session

- Épique 2 : Publication
  - En tant qu'utilisateur connecté, je peux créer un post texte pour partager mes pensées
  - En tant qu'utilisateur, je peux voir tous les posts dans l'ordre du plus récent au plus ancien
  - En tant qu'auteur d'un post, je peux le supprimer pour retirer mon contenu

- Épique 3 : Interaction
  - En tant qu'utilisateur connecté, je peux liker un post pour montrer mon appréciation
  - En tant qu'utilisateur, je peux voir le nombre de likes sur chaque post

- Épique 4 : Profil
  - En tant qu'utilisateur, je peux consulter la page profil d'un autre utilisateur pour voir ses informations et ses posts

## Définition de "Fait" (Done)

Pour considérer une fonctionnalité comme terminée dans le MVP :

- Le code est développé et testé
- Les fonctionnalités répondent aux critères d'acceptance
- L'interface utilisateur est fonctionnelle
- Les erreurs principales sont gérées
- Le code est intégré dans la branche principale
- L'application peut être déployée et testée de bout en bout

## Priorités Post-MVP

Une fois le MVP livré et validé, les fonctionnalités suivantes seront développées par ordre de priorité :

1. Système de commentaires (les commentaires comme `posts` )
2. Système de suivi d'utilisateurs (follow/unfollow)
3. Fil d'actualités personnalisé (posts des utilisateurs suivis)
4. Édition du profil et upload d'avatar
5. Modification des posts
6. Recherche basique

## Métriques de Succès du MVP

Pour évaluer si le MVP est réussi :

- [x] L'application se déploie sans erreur
- [x] 5 utilisateurs testeurs peuvent compléter les flux principaux sans aide
- [x] Les données sont persistées correctement
- [x] Aucune erreur critique en console
- [x] Temps de réponse API < 500ms pour 90% des requêtes
