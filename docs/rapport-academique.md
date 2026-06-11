# Rapport Academique

## Decentralised Academic Assistant

### 1. Introduction

La transformation numerique des etablissements universitaires implique la gestion d'un volume important d'informations academiques: annonces, documents pedagogiques, preuves de consultation et communication entre professeurs et etudiants. Dans un systeme classique centralise, ces donnees dependent fortement d'une base de donnees unique et d'un administrateur de confiance. Cette architecture peut poser des problemes de tracabilite, d'integrite des documents et de verification des actions realisees.

Le projet **Decentralised Academic Assistant** propose une application decentralisee destinee a ameliorer la fiabilite de la communication academique. Elle combine une interface web, un backend Node.js, des smart contracts Solidity et un assistant de type RAG simplifie. L'objectif est de permettre aux professeurs de publier des annonces et d'enregistrer des documents, aux etudiants de consulter les informations selon leur groupe, et au systeme de conserver des preuves verifiables sur blockchain.

### 2. Problematique

Dans un environnement universitaire, plusieurs problemes peuvent apparaitre:

- Les annonces peuvent etre modifiees ou contestees apres publication.
- Les documents partages peuvent etre remplaces sans preuve visible.
- Les etudiants peuvent nier avoir vu une annonce importante.
- Les acces aux informations doivent etre differencies selon les groupes.
- Les reponses fournies par un assistant automatique doivent etre limitees aux donnees academiques autorisees.

La question principale du projet est donc la suivante:

**Comment concevoir une application academique permettant de garantir l'integrite, la tracabilite et le controle d'acces aux informations tout en offrant une experience simple aux professeurs, etudiants et administrateurs ?**

### 3. Objectifs du Projet

Les objectifs fonctionnels du projet sont:

- Gerer des roles academiques: administrateur, professeur, etudiant.
- Associer les etudiants a des groupes tels que `MF1` et `MF2`.
- Permettre au professeur de publier des annonces ciblees par groupe.
- Enregistrer le hash des annonces sur blockchain.
- Permettre l'upload de documents et enregistrer leur empreinte SHA-256 sur blockchain.
- Permettre aux etudiants de verifier l'integrite d'un document.
- Permettre aux etudiants d'accuser reception d'une annonce.
- Fournir un assistant academique qui repond uniquement a partir des donnees accessibles au groupe de l'etudiant.

Les objectifs non fonctionnels sont:

- Assurer la tracabilite des actions importantes.
- Reduire la confiance necessaire dans le serveur central.
- Fournir une interface claire pour chaque type d'utilisateur.
- Garder une architecture modulaire et comprehensible.

#### 3.1 Objectifs pedagogiques

Ce projet a aussi un interet pedagogique. Il permet de mettre en pratique plusieurs concepts etudies dans le domaine de la blockchain et du developpement web:

- la conception de smart contracts avec Solidity;
- l'utilisation d'un environnement local de developpement blockchain avec Hardhat;
- la gestion des roles et des permissions on-chain;
- l'interaction entre une application web et des contrats Ethereum;
- l'utilisation de MetaMask comme portefeuille utilisateur;
- la separation entre donnees lourdes off-chain et preuves legeres on-chain;
- la construction d'une API REST intermediaire;
- la verification d'integrite par empreinte cryptographique.

#### 3.2 Exigences fonctionnelles detaillees

| Identifiant | Exigence | Acteur |
|---|---|---|
| F1 | L'administrateur peut consulter les comptes demo et verifier l'etat du backend. | Admin |
| F2 | Le professeur peut publier une annonce academique. | Professeur |
| F3 | Le professeur peut cibler une annonce vers `MF1`, `MF2` ou `all`. | Professeur |
| F4 | Le professeur peut enregistrer un document et son hash sur blockchain. | Professeur |
| F5 | L'etudiant ne voit que les annonces correspondant a son groupe. | Etudiant |
| F6 | L'etudiant peut accuser reception d'une annonce. | Etudiant |
| F7 | Le professeur peut consulter l'etat des accusés de reception. | Professeur |
| F8 | L'etudiant peut verifier l'integrite d'un document. | Etudiant |
| F9 | L'etudiant peut poser une question a l'assistant academique. | Etudiant |
| F10 | Le systeme doit refuser les actions effectuees avec un role incorrect. | Systeme |

#### 3.3 Exigences non fonctionnelles detaillees

| Categorie | Exigence |
|---|---|
| Securite | Les actions critiques doivent etre controlees par role. |
| Integrite | Les documents et annonces doivent etre verifiables par hash. |
| Tracabilite | Les publications et accusés doivent produire des transactions blockchain. |
| Modularite | Le frontend, le backend et les contrats doivent rester separes. |
| Maintenabilite | Les services backend doivent etre organises par responsabilite. |
| Simplicite | L'application doit rester utilisable dans un scenario de demonstration local. |

### 4. Technologies Utilisees

Le projet repose sur les technologies suivantes:

| Composant | Technologie |
|---|---|
| Smart contracts | Solidity `0.8.20` |
| Framework blockchain | Hardhat |
| Interaction blockchain | Viem |
| Backend | Node.js, Express.js |
| Stockage local MVP | Fichiers JSON |
| Upload de fichiers | Multer |
| Frontend | HTML, CSS, JavaScript modules |
| Wallet | MetaMask |
| Controle d'acces smart contract | OpenZeppelin AccessControl |

### 5. Architecture Generale

L'application est organisee en quatre couches principales:

1. **Frontend**
   Interfaces separees pour l'administrateur, le professeur et l'etudiant:
   - `admin.html`
   - `professor.html`
   - `student.html`

2. **Backend**
   API Express responsable de:
   - recevoir les requetes du frontend;
   - calculer les hashes;
   - interagir avec les smart contracts;
   - stocker les donnees utiles au MVP dans des fichiers JSON;
   - fournir les reponses de l'assistant academique.

3. **Blockchain locale**
   Hardhat fournit un reseau local Ethereum pour deployer et tester les smart contracts.

4. **Smart contracts**
   Les contrats conservent les preuves importantes:
   - roles;
   - hashes des annonces;
   - hashes des documents;
   - accusés de reception.

Schema logique simplifie:

```text
Utilisateur + MetaMask
        |
        v
Frontend HTML/CSS/JS
        |
        v
Backend Express API
        |
        +--> Stockage local JSON
        |
        +--> Smart contracts via Viem
                    |
                    v
              Blockchain Hardhat
```

#### 5.1 Justification de l'architecture

L'architecture choisie suit une logique hybride: les donnees volumineuses ou modifiables sont conservees off-chain, tandis que les preuves critiques sont enregistrees on-chain. Ce choix est important car stocker directement tous les documents et toutes les annonces sur blockchain serait couteux et peu efficace. La blockchain est donc utilisee pour ce qu'elle apporte de plus utile: l'immutabilite, la tracabilite et la verification.

Dans ce projet, le contenu complet d'une annonce reste dans le stockage local du backend, mais son hash est publie dans le contrat `AnnouncementLog`. De meme, un document est stocke localement dans le dossier d'upload du backend, alors que son empreinte SHA-256 est publiee dans `DocumentRegistry`. Ainsi, si le contenu change, le hash recalcule ne correspondra plus au hash enregistre sur blockchain.

#### 5.2 Separation des responsabilites

| Couche | Responsabilite principale | Exemple |
|---|---|---|
| Frontend | Interaction utilisateur | Connexion wallet, formulaires, affichage |
| Backend | Coordination applicative | Validation, hash, stockage, appels blockchain |
| Smart contracts | Regles de confiance | Roles, publications, documents, accusés |
| Stockage JSON | Donnees applicatives MVP | Contenu d'annonce, metadata document |
| MetaMask | Identite utilisateur | Adresse wallet connectee |

#### 5.3 Flux global d'une publication

Le flux de publication d'une annonce est le suivant:

1. Le professeur connecte son wallet MetaMask.
2. Le frontend recupere l'adresse connectee.
3. Le professeur saisit le contenu, la categorie et le groupe cible.
4. Le frontend envoie ces informations au backend.
5. Le backend verifie que l'adresse est bien professor on-chain.
6. Le backend calcule le hash du contenu.
7. Le backend signe la transaction avec la cle professor configuree.
8. Le smart contract `AnnouncementLog` verifie le role professor.
9. Le contrat enregistre le hash et emet un evenement.
10. Le backend stocke le contenu complet et les metadata dans `announcements.json`.
11. Le frontend affiche le resultat et le hash de transaction.

Ce flux permet d'avoir a la fois une experience simple pour l'utilisateur et une preuve blockchain de la publication.

### 6. Description des Smart Contracts

#### 6.1 RoleManager

Le contrat `RoleManager` gere les droits des utilisateurs. Il utilise `AccessControl` d'OpenZeppelin et definit trois roles:

- `ADMIN_ROLE`
- `PROFESSOR_ROLE`
- `STUDENT_ROLE`

Fonctions principales:

- `assignAdmin(address account)`: attribue le role administrateur.
- `assignProfessor(address account)`: attribue le role professeur.
- `assignStudent(address account)`: attribue le role etudiant.
- `assignGroup(address account, string groupName)`: associe un utilisateur a un groupe.
- `isAdmin(address account)`: verifie si une adresse est administrateur.
- `isProfessor(address account)`: verifie si une adresse est professeur.
- `isStudent(address account)`: verifie si une adresse est etudiant.
- `getUserGroup(address account)`: retourne le groupe d'un utilisateur.

Ce contrat est central car les autres contrats l'utilisent pour verifier les droits avant d'autoriser certaines actions.

##### Structure interne

Le contrat conserve un mapping:

```solidity
mapping(address => string) private userGroups;
```

Ce mapping associe une adresse Ethereum a un groupe academique. Par exemple, l'adresse de l'etudiant MF1 est associee a la chaine `"MF1"`. Cette information est ensuite utilisee par le backend pour filtrer les annonces et documents visibles par l'etudiant.

##### Evenements

Le contrat emet des evenements lors de l'attribution des roles ou groupes:

- `AdminAssigned`
- `ProfessorAssigned`
- `StudentAssigned`
- `GroupAssigned`

Ces evenements facilitent l'audit et permettent de reconstruire l'historique des attributions.

#### 6.2 AnnouncementLog

Le contrat `AnnouncementLog` enregistre les annonces publiees par les professeurs. Il ne stocke pas le contenu complet de l'annonce, mais uniquement son hash, sa categorie, son groupe cible, son timestamp et l'adresse du publieur.

Fonction principale:

- `publishAnnouncement(bytes32 contentHash, string category, string targetGroup)`

Cette fonction est protegee par le modificateur `onlyProfessor`, ce qui signifie que seuls les comptes possedant le role professeur peuvent publier.

Verification:

- `verifyAnnouncement(uint256 announcementId, bytes32 submittedHash)` compare un hash soumis avec le hash enregistre.

##### Donnees stockees

Chaque annonce contient:

| Champ | Description |
|---|---|
| `id` | Identifiant de l'annonce on-chain |
| `contentHash` | Hash du contenu de l'annonce |
| `category` | Type d'annonce: exam, deadline, course ou general |
| `targetGroup` | Groupe cible |
| `timestamp` | Date blockchain de publication |
| `publisher` | Adresse du professeur |

Le contenu complet n'est pas stocke dans le smart contract. Cette decision reduit la taille des donnees on-chain et evite d'exposer publiquement tout le texte.

#### 6.3 DocumentRegistry

Le contrat `DocumentRegistry` enregistre les empreintes cryptographiques des documents. L'objectif est de garantir qu'un document consulte ou verifie par un etudiant correspond bien au document original publie par le professeur.

Fonctions principales:

- `registerDocument(bytes32 fileHash, string fileName, string targetGroup)`
- `verifyDocument(bytes32 submittedHash)`
- `getDocument(uint256 documentId)`
- `getDocumentIdByHash(bytes32 fileHash)`

Le contrat refuse l'enregistrement d'un document deja connu par son hash, ce qui evite les doublons.

##### Verification d'integrite

Lorsqu'un etudiant veut verifier un document, le backend calcule le hash du fichier fourni et appelle la fonction `verifyDocument`. Si le hash existe dans `documentIdByHash`, le document est considere comme valide. Si le hash est absent, cela signifie que le fichier n'a pas ete enregistre ou qu'il a ete modifie.

Cette approche est adaptee au contexte academique, car un changement minime dans un fichier produit une empreinte differente.

#### 6.4 AcknowledgmentLog

Le contrat `AcknowledgmentLog` permet aux etudiants d'accuser reception d'une annonce.

Fonctions principales:

- `acknowledge(uint256 announcementId)`
- `hasAcknowledged(uint256 announcementId, address student)`
- `getAcknowledgmentTimestamp(uint256 announcementId, address student)`

La fonction `acknowledge` est protegee par `onlyStudent` et empeche un etudiant d'accuser reception plusieurs fois pour la meme annonce.

##### Importance academique de l'accuse de reception

Dans un contexte universitaire, certaines annonces sont sensibles: examens, delais de rendu, changement de salle, absence d'un professeur. L'accuse de reception permet de prouver qu'un etudiant donne a bien confirme la consultation d'une annonce. Le contrat conserve un timestamp, ce qui permet de connaitre le moment exact de la confirmation.

### 6.5 Synthese des contrats

| Contrat | Acteur principal | Donnee critique | Controle d'acces |
|---|---|---|---|
| `RoleManager` | Admin | Roles et groupes | `onlyAdmin` |
| `AnnouncementLog` | Professeur | Hash d'annonce | `onlyProfessor` |
| `DocumentRegistry` | Professeur | Hash de document | `onlyProfessor` |
| `AcknowledgmentLog` | Etudiant | Accuse de reception | `onlyStudent` |

### 7. Backend

Le backend est developpe avec Express.js. Il expose une API REST consommee par le frontend.

Principaux modules:

- `server.js`: configuration generale du serveur Express.
- `blockchain.service.js`: interaction avec les smart contracts via Viem.
- `hash.service.js`: calcul des empreintes SHA-256.
- `storage.service.js`: lecture et ecriture des fichiers JSON.
- `rag.service.js`: recuperation de contexte et generation de reponses de l'assistant.

Routes principales:

| Route | Role |
|---|---|
| `/api/health` | Verifier l'etat du backend |
| `/api/announcements` | Publier, lister et verifier les annonces |
| `/api/documents` | Uploader, lister et verifier les documents |
| `/api/acknowledgments` | Gerer les accusés de reception |
| `/api/ai` | Interroger l'assistant academique |
| `/api/roles` | Exposer les roles demo |

Le backend utilise des cles privees de demonstration pour signer les transactions locales. Ces cles correspondent aux comptes Hardhat et ne doivent jamais etre utilisees sur un reseau public.

#### 7.1 Configuration du backend

Le backend lit sa configuration depuis `backend/.env`. Les variables importantes sont:

| Variable | Role |
|---|---|
| `PORT` | Port du serveur Express |
| `RPC_URL` | URL du noeud blockchain local |
| `CONTRACTS_CONFIG_PATH` | Chemin vers les adresses et ABI des contrats |
| `ADMIN_PRIVATE_KEY` | Cle demo de l'administrateur |
| `PROFESSOR_PRIVATE_KEY` | Cle demo du professeur |
| `STUDENT_MF1_PRIVATE_KEY` | Cle demo de l'etudiant MF1 |
| `STUDENT_MF2_PRIVATE_KEY` | Cle demo de l'etudiant MF2 |

Le fichier `shared/contracts.json` est genere apres le deploiement. Il contient les adresses des contrats et leurs ABI. Le backend l'utilise pour savoir ou envoyer les transactions.

#### 7.2 Detail des routes API

##### Annonces

| Methode | Route | Description |
|---|---|---|
| `POST` | `/api/announcements` | Publier une annonce |
| `GET` | `/api/announcements` | Lister les annonces |
| `GET` | `/api/announcements/:id` | Obtenir une annonce precise |
| `POST` | `/api/announcements/:id/verify` | Verifier le hash d'une annonce |

Exemple de corps pour publier une annonce:

```json
{
  "publisherAddress": "0x70997970c51812dc3a010c7d01b50e0d17dc79c8",
  "content": "Exam will be on June 12 at 10:00",
  "category": "exam",
  "targetGroup": "MF1"
}
```

##### Documents

| Methode | Route | Description |
|---|---|---|
| `POST` | `/api/documents` | Uploader et enregistrer un document |
| `GET` | `/api/documents` | Lister les documents |
| `GET` | `/api/documents/:id` | Obtenir un document |
| `POST` | `/api/documents/verify` | Verifier l'integrite d'un document |

L'upload utilise `multipart/form-data`, car le formulaire contient un fichier.

##### Accuses de reception

| Methode | Route | Description |
|---|---|---|
| `POST` | `/api/acknowledgments/:announcementId` | Accuser reception |
| `GET` | `/api/acknowledgments/:announcementId/:studentAddress` | Verifier l'etat d'un etudiant |
| `GET` | `/api/acknowledgments/:announcementId` | Lister les statuts connus |

##### Assistant academique

| Methode | Route | Description |
|---|---|---|
| `GET` | `/api/ai/status` | Verifier l'etat du module IA |
| `POST` | `/api/ai/ask` | Poser une question |

#### 7.3 Gestion des erreurs

Le backend renvoie des erreurs explicites lorsque:

- un champ obligatoire est absent;
- l'adresse fournie n'est pas professeur;
- l'adresse fournie n'est pas etudiant;
- la cle privee configuree ne correspond pas a l'adresse connectee;
- le document n'existe pas;
- l'annonce n'existe pas;
- le smart contract refuse une transaction.

Exemple d'erreur rencontree pendant la demonstration:

```text
Configured backend professor private key does not match publisherAddress.
```

Cette erreur indique que le wallet connecte dans MetaMask ne correspond pas a la cle privee professor utilisee par le backend pour signer la transaction.

### 8. Frontend

Le frontend est compose de trois espaces:

#### 8.1 Interface Administrateur

L'administrateur peut:

- connecter son wallet;
- verifier l'etat du backend;
- consulter les comptes demo;
- visualiser les roles et groupes initialises.

#### 8.2 Interface Professeur

Le professeur peut:

- connecter son wallet;
- publier une annonce;
- choisir une categorie: examen, deadline, cours ou general;
- cibler un groupe: `MF1`, `MF2` ou `all`;
- uploader un document;
- consulter les annonces et documents publies;
- charger les accusés de reception des etudiants.

#### 8.3 Interface Etudiant

L'etudiant peut:

- connecter son wallet;
- charger les annonces visibles selon son groupe;
- accuser reception d'une annonce;
- verifier s'il a deja accuse reception;
- poser une question a l'assistant academique;
- verifier l'integrite d'un document.

#### 8.4 Ergonomie et design

L'interface a ete organisee autour de cartes fonctionnelles. Chaque carte represente une action ou un bloc d'information: wallet, publication, upload, annonces, assistant, verification. Cette organisation rend la navigation plus simple pour un utilisateur non technique.

Le CSS utilise:

- une palette claire adaptee a une application academique;
- des badges pour distinguer categories et groupes;
- des messages de statut differencies: succes, erreur, avertissement;
- des tableaux pour les donnees structurees;
- un design responsive pour les petits ecrans.

#### 8.5 Role de MetaMask

MetaMask sert a identifier l'utilisateur par son adresse Ethereum. Dans le MVP, le backend signe certaines transactions avec des cles configurees, mais il compare quand meme l'adresse connectee au compte attendu. Cela evite qu'un utilisateur connecte comme etudiant puisse publier une annonce professor.

Dans une version plus avancee, l'utilisateur signerait directement les transactions ou signerait un message d'authentification avec MetaMask.

### 9. Assistant Academique

L'assistant implemente une approche RAG simplifiee. Il ne fait pas appel a un modele externe dans cette version MVP. Il fonctionne selon les etapes suivantes:

1. Recuperer les annonces et documents accessibles au groupe de l'etudiant.
2. Transformer ces donnees en enregistrements textuels.
3. Tokeniser la question de l'utilisateur.
4. Calculer un score de correspondance entre la question et les donnees disponibles.
5. Retourner les trois resultats les plus pertinents.
6. Generer une reponse basee uniquement sur ces resultats.

Ce choix limite le risque de reponses inventees, car l'assistant ne repond qu'a partir des informations academiques stockees localement et filtrees par groupe.

#### 9.1 Exemple de fonctionnement

Si un etudiant MF1 pose la question:

```text
When is the exam?
```

L'assistant recupere uniquement les annonces et documents dont `targetGroup` vaut `MF1` ou `all`. Ensuite, il cherche les mots importants dans les textes disponibles. Si une annonce contient le mot `exam`, elle obtient un score positif et peut etre utilisee pour construire la reponse.

Exemple de reponse:

```text
Based on verified announcement #1: Exam will be on June 12 at 10:00
```

#### 9.2 Limitation volontaire de l'assistant

L'assistant ne doit pas inventer des informations. S'il ne trouve pas de contexte pertinent, il retourne un message de fallback:

```text
I could not find verified academic information related to your question.
```

Ce comportement est important dans un domaine academique, car une mauvaise information peut avoir un impact direct sur les etudiants.

### 10. Securite et Controle d'Acces

Le projet integre plusieurs mecanismes de securite:

- Les roles sont geres on-chain par `RoleManager`.
- Les fonctions sensibles des smart contracts sont protegees par `onlyProfessor` ou `onlyStudent`.
- Le backend verifie que l'adresse envoyee par le frontend correspond au role attendu.
- Le backend verifie aussi que la cle privee configuree correspond a l'adresse connectee.
- Les documents sont verifies par hash SHA-256.
- Les annonces sont verifiables par hash.
- Les accusés de reception sont horodates et non repetables.

Limites de securite du MVP:

- Les donnees completes sont stockees dans des fichiers JSON locaux.
- Les cles privees de demonstration sont configurees cote backend.
- Il n'y a pas encore d'authentification par signature MetaMask cote API.
- Le systeme utilise un reseau Hardhat local, pas un reseau public ou de testnet.

#### 10.1 Modele de menace simplifie

| Risque | Protection actuelle | Limite restante |
|---|---|---|
| Un etudiant publie une annonce | `onlyProfessor` dans `AnnouncementLog` | Le backend doit etre bien configure |
| Un document est modifie | Verification par SHA-256 | Le stockage local reste modifiable |
| Un etudiant accuse reception deux fois | Mapping anti-duplication dans `AcknowledgmentLog` | Applicable seulement on-chain |
| Un compte non autorise consulte des donnees | Filtrage par groupe cote backend | Pas encore de signature d'authentification |
| Une mauvaise cle backend est utilisee | Comparaison cle/adresse | Configuration manuelle necessaire |

#### 10.2 Integrite par hash

Le hash est une empreinte unique calculee a partir d'un contenu. Si le contenu change, meme legerement, le hash change. Dans ce projet:

- les annonces sont hachees comme texte;
- les documents sont haches comme fichiers binaires;
- le hash est publie sur blockchain;
- la verification consiste a recalculer le hash et le comparer a la valeur on-chain.

Cette methode permet de prouver qu'un document ou une annonce n'a pas ete altere apres son enregistrement.

#### 10.3 Difference entre authentification et autorisation

Il faut distinguer deux notions:

- **Authentification**: prouver l'identite d'un utilisateur.
- **Autorisation**: verifier que cet utilisateur a le droit d'effectuer une action.

Dans le MVP, l'autorisation est fortement representee par les roles on-chain. L'authentification reste simplifiee: le frontend lit l'adresse MetaMask, et le backend verifie les roles avec cette adresse. Une amelioration importante serait d'ajouter une signature de message pour prouver que l'utilisateur controle vraiment la cle privee du wallet.

### 11. Scenario de Demonstration

Le scenario de test typique est le suivant:

1. Lancer le noeud blockchain local:

```bash
npm run node
```

2. Deployer les smart contracts:

```bash
npm run deploy
```

3. Initialiser les roles demo:

```bash
npm run seed
```

4. Lancer le backend:

```bash
cd backend
node src/server.js
```

5. Lancer le frontend:

```bash
python3 -m http.server 5173 --bind 127.0.0.1 --directory frontend
```

6. Ouvrir l'interface professeur:

```text
http://127.0.0.1:5173/professor.html
```

7. Connecter le compte professeur:

```text
0x70997970c51812dc3a010c7d01b50e0d17dc79c8
```

8. Publier une annonce ciblee `MF1`.

9. Ouvrir l'interface etudiant:

```text
http://127.0.0.1:5173/student.html
```

10. Connecter l'etudiant `MF1`:

```text
0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc
```

11. Verifier que l'annonce est visible, puis accuser reception.

12. Retourner dans l'espace professeur pour verifier l'accuse de reception.

#### 11.1 Scenario alternatif: verification d'un document

1. Le professeur ouvre `professor.html`.
2. Il connecte le compte professeur.
3. Il choisit un fichier et un groupe cible.
4. Le backend calcule le hash du fichier.
5. Le contrat `DocumentRegistry` enregistre ce hash.
6. L'etudiant ouvre `student.html`.
7. Il upload le meme fichier dans la section de verification.
8. Le backend recalcule le hash.
9. Si le hash existe on-chain, l'interface affiche que le document est valide.

#### 11.2 Scenario alternatif: assistant academique

1. L'etudiant connecte son wallet.
2. Le backend determine son groupe via `RoleManager`.
3. L'etudiant pose une question.
4. Le backend recupere uniquement les annonces et documents accessibles.
5. L'assistant cherche les sources pertinentes.
6. La reponse est affichee avec les sources utilisees.

Ce scenario montre que l'assistant respecte le controle d'acces par groupe.

### 12. Comptes Demo

| Role | Adresse |
|---|---|
| Admin | `0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266` |
| Professeur | `0x70997970c51812dc3a010c7d01b50e0d17dc79c8` |
| Etudiant MF1 | `0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc` |
| Etudiant MF2 | `0x90f79bf6eb2c4f870365e785982e1f101e93b906` |

### 13. Tests

Le projet contient des tests Hardhat pour verifier les smart contracts:

- `RoleManager.test.js`
- `AnnouncementLog.test.js`
- `DocumentRegistry.test.js`
- `AcknowledgmentLog.test.js`

Ces tests permettent de verifier:

- l'attribution correcte des roles;
- l'interdiction d'acces aux comptes non autorises;
- la publication d'annonces par les professeurs;
- l'enregistrement et la verification de documents;
- l'accuse de reception par les etudiants;
- la prevention des doubles accusés de reception.

Commande d'execution:

```bash
npm test
```

#### 13.1 Tests du contrat RoleManager

Les tests du contrat `RoleManager` doivent verifier que:

- le deployer possede le role admin au depart;
- seul un admin peut attribuer des roles;
- un professeur peut etre assigne correctement;
- un etudiant peut etre assigne correctement;
- un groupe peut etre associe a une adresse;
- une adresse nulle est refusee.

#### 13.2 Tests du contrat AnnouncementLog

Les tests du contrat `AnnouncementLog` doivent verifier que:

- un professeur peut publier une annonce;
- un non-professeur ne peut pas publier;
- un hash vide est refuse;
- la verification retourne `true` pour le bon hash;
- la verification retourne `false` pour un hash different;
- l'evenement `AnnouncementPublished` est emis.

#### 13.3 Tests du contrat DocumentRegistry

Les tests du contrat `DocumentRegistry` doivent verifier que:

- un professeur peut enregistrer un document;
- un non-professeur ne peut pas enregistrer;
- un document duplique est refuse;
- `verifyDocument` retourne `true` pour un hash connu;
- `verifyDocument` retourne `false` pour un hash inconnu;
- l'identifiant du document peut etre retrouve par hash.

#### 13.4 Tests du contrat AcknowledgmentLog

Les tests du contrat `AcknowledgmentLog` doivent verifier que:

- un etudiant peut accuser reception;
- un non-etudiant est refuse;
- un double accuse de reception est refuse;
- le timestamp peut etre recupere;
- `hasAcknowledged` retourne l'etat correct.

#### 13.5 Tests manuels de l'application

| Test | Resultat attendu |
|---|---|
| Connexion professeur | L'adresse professor est affichee |
| Publication annonce MF1 | Transaction creee et annonce affichee |
| Connexion etudiant MF1 | Groupe MF1 affiche |
| Consultation annonce MF1 | L'annonce ciblee MF1 est visible |
| Connexion etudiant MF2 | Les annonces MF1 ne sont pas visibles |
| Accuse de reception | Statut success et timestamp |
| Verification document valide | Resultat valide |
| Verification document modifie | Resultat invalide |

### 14. Difficultes Rencontrees

Plusieurs difficultes techniques peuvent etre identifiees:

- Synchroniser les adresses MetaMask avec les cles privees configurees dans le backend.
- Assurer que les smart contracts sont redeployes apres chaque redemarrage du reseau Hardhat.
- Maintenir la coherence entre les donnees JSON locales et les donnees on-chain.
- Gerer la difference entre le contenu complet d'une annonce et son hash stocke sur blockchain.
- Filtrer correctement les donnees visibles selon le groupe de l'etudiant.

#### 14.1 Probleme de correspondance entre adresse et cle privee

Une difficulte concrete rencontree pendant l'execution concerne la configuration de la cle `PROFESSOR_PRIVATE_KEY`. Le frontend envoyait l'adresse professor connectee via MetaMask, mais le backend signait la transaction avec une cle privee differente. Le backend a donc renvoye l'erreur:

```text
Configured backend professor private key does not match publisherAddress.
```

La correction a consiste a verifier l'adresse derivee de la cle privee et a s'assurer qu'elle correspond bien a:

```text
0x70997970c51812dc3a010c7d01b50e0d17dc79c8
```

Cette difficulte montre l'importance de la coherence entre:

- les comptes Hardhat;
- les comptes importes dans MetaMask;
- les cles configurees dans le backend;
- les roles attribues par le script de seed.

#### 14.2 Coherence entre blockchain et stockage local

Le projet utilise deux sources de donnees:

- la blockchain pour les preuves;
- les fichiers JSON pour les contenus et metadata.

Cette approche est simple pour un MVP, mais elle oblige a garder une coherence entre les deux. Par exemple, si le reseau Hardhat est redemarre, les contrats doivent etre redeployes et les donnees locales peuvent faire reference a d'anciennes transactions. En production, il faudrait une strategie plus robuste de synchronisation.

### 15. Limites du Projet

Le projet constitue un MVP et presente donc certaines limites:

- Le stockage local JSON n'est pas adapte a une production reelle.
- Le backend signe certaines transactions avec des cles configurees dans `.env`.
- L'authentification API ne repose pas encore sur une signature cryptographique du wallet.
- L'assistant academique est base sur une recherche lexicale simple.
- Le systeme n'integre pas encore IPFS ou un stockage decentralise pour les documents.
- Le projet est teste principalement sur un reseau local Hardhat.

#### 15.1 Limites fonctionnelles

- Il n'existe pas encore de creation dynamique de nouveaux groupes depuis l'interface.
- Les roles sont initialises par script et non par une interface admin complete.
- Le systeme ne gere pas encore les matieres, semestres ou filieres de maniere avancee.
- L'assistant ne conserve pas encore un historique complet de conversation.

#### 15.2 Limites techniques

- Le backend utilise des fichiers JSON, ce qui n'est pas adapte a plusieurs utilisateurs simultanes.
- Les transactions blockchain sont signees cote serveur dans le MVP.
- Il n'y a pas de mecanisme de migration de donnees.
- Les fichiers uploades sont stockes localement.
- Le reseau utilise est local, donc les preuves ne persistent pas apres redemarrage complet du noeud.

### 16. Perspectives d'Amelioration

Les ameliorations possibles sont:

- Ajouter une authentification par signature MetaMask.
- Remplacer les fichiers JSON par une base de donnees.
- Stocker les documents sur IPFS et enregistrer le CID sur blockchain.
- Deployer les contrats sur un testnet Ethereum compatible.
- Ajouter un tableau de bord statistique pour l'administration.
- Ajouter des notifications pour les nouvelles annonces.
- Integrer un vrai modele LLM avec un RAG vectoriel.
- Ajouter une gestion plus avancee des groupes, filieres et matieres.
- Ajouter des tests end-to-end avec Playwright.

#### 16.1 Evolution vers une version production

Pour transformer ce MVP en application plus proche d'une production, plusieurs changements seraient necessaires:

1. Remplacer le stockage JSON par PostgreSQL, MongoDB ou une autre base adaptee.
2. Ajouter une authentification par signature MetaMask.
3. Faire signer les transactions directement par les utilisateurs lorsque c'est possible.
4. Ajouter IPFS pour stocker les documents de maniere decentralisee.
5. Deployer les contrats sur un testnet comme Sepolia.
6. Ajouter une gestion des erreurs plus complete cote frontend.
7. Ajouter des journaux d'audit backend.
8. Ajouter un systeme de sauvegarde et restauration.

#### 16.2 Evolution de l'assistant academique

L'assistant pourrait etre ameliore avec:

- une base vectorielle pour rechercher le contexte par similarite semantique;
- un modele de langage pour generer des reponses plus naturelles;
- une citation precise des sources utilisees;
- un controle strict pour empecher l'acces aux documents d'un autre groupe;
- un historique des questions posees;
- une evaluation automatique de la pertinence des reponses.

### 17. Manuel d'Utilisation

#### 17.1 Utilisation par l'administrateur

1. Ouvrir `admin.html`.
2. Connecter le wallet admin.
3. Verifier que le backend repond.
4. Consulter les comptes demo et leurs roles.

L'interface admin sert surtout a la demonstration et a la verification de l'environnement.

#### 17.2 Utilisation par le professeur

1. Importer le compte professeur dans MetaMask.
2. Ouvrir `professor.html`.
3. Cliquer sur `Connect Wallet`.
4. Saisir une annonce.
5. Choisir une categorie.
6. Choisir le groupe cible.
7. Cliquer sur `Publish`.
8. Verifier que la transaction est creee.

Pour enregistrer un document:

1. Selectionner le groupe cible.
2. Choisir un fichier.
3. Cliquer sur `Upload and Register`.
4. Verifier que le hash et la transaction sont affiches.

#### 17.3 Utilisation par l'etudiant

1. Importer le compte etudiant dans MetaMask.
2. Ouvrir `student.html`.
3. Connecter le wallet.
4. Consulter les annonces visibles.
5. Cliquer sur `Acknowledge` pour confirmer une annonce.
6. Poser une question a l'assistant.
7. Verifier un document en uploadant le fichier.

### 18. Analyse Critique

Le projet reussit a demontrer le role de la blockchain dans un cas academique concret. Il ne cherche pas a tout decentraliser, mais a decentraliser les preuves essentielles. Cette approche est pertinente, car elle evite de surcharger la blockchain avec des donnees volumineuses.

Le principal point fort du projet est la separation claire entre:

- contenu academique lisible;
- preuve cryptographique;
- controle d'acces par role;
- interface utilisateur simple.

Le principal point faible est la dependance au backend pour certaines signatures dans le MVP. Cette decision simplifie la demonstration, mais elle limite la decentralisation effective. Une version plus avancee devrait faire signer les transactions directement par les utilisateurs ou mettre en place un protocole d'autorisation plus robuste.

### 19. Annexe Technique Detaillee

Cette section presente une analyse plus technique de l'implementation. Elle decrit les structures de donnees, les flux internes, les algorithmes et les choix de conception utilises dans le projet.

#### 19.1 Arborescence du projet

L'organisation du projet est la suivante:

```text
blockchaineproject/
├── contracts/
│   ├── RoleManager.sol
│   ├── AnnouncementLog.sol
│   ├── DocumentRegistry.sol
│   └── AcknowledgmentLog.sol
├── scripts/
│   ├── deploy.js
│   └── seedRoles.js
├── backend/
│   ├── src/
│   │   ├── server.js
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── data/
│   │   └── uploads/
│   └── .env
├── frontend/
│   ├── admin.html
│   ├── professor.html
│   ├── student.html
│   ├── css/
│   └── js/
├── shared/
│   └── contracts.json
├── test/
└── hardhat.config.js
```

Cette structure separe clairement:

- les contrats blockchain;
- les scripts de deploiement;
- le backend API;
- le frontend utilisateur;
- les tests;
- les artefacts partages entre backend et blockchain.

#### 19.2 Cycle de deploiement technique

Le deploiement suit les etapes suivantes:

1. Compilation Solidity par Hardhat.
2. Demarrage d'un reseau Ethereum local.
3. Deploiement de `RoleManager`.
4. Deploiement de `AnnouncementLog` avec l'adresse de `RoleManager`.
5. Deploiement de `DocumentRegistry` avec l'adresse de `RoleManager`.
6. Deploiement de `AcknowledgmentLog` avec l'adresse de `RoleManager`.
7. Generation de `shared/contracts.json`.
8. Execution du script `seedRoles.js`.

Le fichier `shared/contracts.json` contient une structure de ce type:

```json
{
  "network": "localhost",
  "chainId": 31337,
  "contracts": {
    "RoleManager": {
      "address": "0x...",
      "abi": []
    }
  }
}
```

Le backend depend de ce fichier pour charger dynamiquement les adresses et ABI des contrats.

#### 19.3 Configuration Hardhat

Le fichier `hardhat.config.js` definit deux reseaux:

| Reseau | Type | Utilisation |
|---|---|---|
| `hardhat` | `edr-simulated` | Tests automatiques |
| `localhost` | HTTP | Deploiement sur noeud local |

Le `chainId` utilise est `31337`, qui correspond classiquement aux reseaux de developpement Hardhat.

#### 19.4 Interaction blockchain avec Viem

Le backend utilise Viem pour:

- creer un client public;
- creer un client wallet a partir d'une cle privee;
- appeler des fonctions `read`;
- envoyer des transactions `write`;
- attendre les receipts de transaction;
- parser les logs d'evenements.

Flux simplifie d'une transaction:

```text
Cle privee backend
      |
      v
privateKeyToAccount()
      |
      v
createWalletClient()
      |
      v
contract.write.functionName()
      |
      v
waitForTransactionReceipt()
      |
      v
parseEventLogs()
```

Ce flux est utilise pour publier une annonce, enregistrer un document ou accuser reception.

#### 19.5 Modele de donnees des annonces

Une annonce est stockee off-chain dans `backend/src/data/announcements.json`. Elle contient les champs suivants:

| Champ | Type | Description |
|---|---|---|
| `id` | number | Identifiant local |
| `onChainAnnouncementId` | number | Identifiant dans le smart contract |
| `publisherAddress` | string | Adresse envoyee par le frontend |
| `signerAddress` | string | Adresse derivee de la cle backend |
| `content` | string | Contenu complet de l'annonce |
| `contentHash` | bytes32/string | Hash SHA-256 du contenu |
| `category` | string | Categorie de l'annonce |
| `targetGroup` | string | Groupe cible |
| `transactionHash` | string | Hash de la transaction blockchain |
| `createdAt` | string | Date ISO cote backend |

Le contrat ne conserve que:

```text
id, contentHash, category, targetGroup, timestamp, publisher
```

Cette separation permet d'avoir un contenu lisible off-chain et une preuve verifiable on-chain.

#### 19.6 Modele de donnees des documents

Un document contient:

| Champ | Type | Description |
|---|---|---|
| `id` | number | Identifiant local |
| `onChainDocumentId` | number | Identifiant on-chain |
| `uploaderAddress` | string | Adresse professeur |
| `signerAddress` | string | Adresse signataire backend |
| `originalName` | string | Nom original du fichier |
| `fileName` | string | Nom stocke localement |
| `fileHash` | bytes32/string | Hash du fichier |
| `targetGroup` | string | Groupe cible |
| `transactionHash` | string | Transaction blockchain |
| `createdAt` | string | Date ISO |

Le fichier lui-meme est stocke dans `backend/src/uploads/documents/`. Le smart contract conserve seulement son hash et ses metadata minimales.

#### 19.7 Modele de donnees des utilisateurs

Le fichier `users.json` contient les utilisateurs connus du MVP. Il sert notamment a afficher les statuts d'accuse de reception pour les etudiants.

Exemple logique:

```json
{
  "walletAddress": "0x3c44...",
  "role": "STUDENT",
  "group": "MF1"
}
```

Le role reel est aussi verifie sur blockchain. Le fichier JSON sert donc a faciliter l'affichage et la demonstration.

#### 19.8 Pseudo-code: publication d'une annonce

```text
function publishAnnouncement(request):
    validate publisherAddress, content, category, targetGroup

    if RoleManager.isProfessor(publisherAddress) == false:
        return 403

    contentHash = sha256(content)

    signer = accountFromPrivateKey(PROFESSOR_PRIVATE_KEY)

    if signer.address != publisherAddress:
        throw configuration error

    tx = AnnouncementLog.publishAnnouncement(
        contentHash,
        category,
        targetGroup
    )

    receipt = waitForReceipt(tx)
    event = parse AnnouncementPublished

    save local announcement in JSON

    return local id, on-chain id, contentHash, tx hash
```

Cette logique montre que le backend effectue deux validations: une validation de role on-chain et une validation de coherence entre l'adresse frontend et la cle backend.

#### 19.9 Pseudo-code: verification d'un document

```text
function verifyDocument(file):
    if file is missing:
        return 400

    submittedHash = sha256(file.buffer)

    verified = DocumentRegistry.verifyDocument(submittedHash)

    if verified:
        documentId = DocumentRegistry.getDocumentIdByHash(submittedHash)
        localDocument = find local document by hash
    else:
        documentId = null
        localDocument = null

    return verified, submittedHash, documentId, localDocument
```

La verification ne compare pas le nom du fichier. Elle repose sur son contenu. Un fichier renomme mais non modifie garde donc le meme hash et reste valide.

#### 19.10 Pseudo-code: accuse de reception

```text
function acknowledge(announcementId, studentAddress):
    announcement = find local announcement

    if announcement not found:
        return 404

    group = RoleManager.getUserGroup(studentAddress)

    if announcement.targetGroup != group and announcement.targetGroup != "all":
        return 403

    if RoleManager.isStudent(studentAddress) == false:
        return 403

    privateKey = getDemoStudentPrivateKey(studentAddress)
    signer = accountFromPrivateKey(privateKey)

    if signer.address != studentAddress:
        throw configuration error

    tx = AcknowledgmentLog.acknowledge(onChainAnnouncementId)
    receipt = waitForReceipt(tx)

    return signerAddress, txHash, timestamp
```

Ce flux empeche un etudiant d'accuser reception pour une annonce qui ne correspond pas a son groupe.

#### 19.11 Sequences techniques

##### Publication d'une annonce

```text
Professor UI
    -> API POST /api/announcements
        -> isProfessor(publisherAddress)
            -> RoleManager.read.isProfessor
        -> hashText(content)
        -> publishAnnouncementOnChain()
            -> AnnouncementLog.write.publishAnnouncement
            -> waitForTransactionReceipt
            -> parse AnnouncementPublished
        -> write announcements.json
    <- JSON response
```

##### Consultation et filtrage etudiant

```text
Student UI
    -> API GET /api/announcements?walletAddress=0x...
        -> RoleManager.read.getUserGroup(walletAddress)
        -> read announcements.json
        -> filter targetGroup == group OR targetGroup == "all"
    <- announcements[]
```

##### Assistant academique

```text
Student UI
    -> API POST /api/ai/ask
        -> getUserGroup(studentAddress)
        -> read announcements.json + documents.json
        -> filter by group
        -> tokenize question
        -> score records
        -> select top 3
        -> generate answer
    <- answer + sources
```

#### 19.12 Details des endpoints reels

Les routes implementees sont:

| Methode | Endpoint | Controller |
|---|---|---|
| `GET` | `/api/health` | `server.js` |
| `POST` | `/api/announcements` | `createAnnouncement` |
| `GET` | `/api/announcements` | `getAnnouncements` |
| `GET` | `/api/announcements/:id` | `getAnnouncementById` |
| `POST` | `/api/announcements/:id/verify` | `verifyAnnouncement` |
| `POST` | `/api/documents/upload` | `uploadDocument` |
| `POST` | `/api/documents/verify` | `verifyDocument` |
| `GET` | `/api/documents/hash/:hash` | `getDocumentByHash` |
| `GET` | `/api/documents/:id` | `getDocumentById` |
| `GET` | `/api/documents` | `getDocuments` |
| `POST` | `/api/acknowledgments/:announcementId` | `acknowledgeAnnouncement` |
| `GET` | `/api/acknowledgments/:announcementId/:studentAddress` | `getStudentAcknowledgmentStatus` |
| `GET` | `/api/acknowledgments/:announcementId` | `getAcknowledgmentsForAnnouncement` |
| `GET` | `/api/ai` | `getAiStatus` |
| `POST` | `/api/ai/ask` | `askAssistant` |
| `GET` | `/api/roles` | `getRoles` |

#### 19.13 Validation cote backend

Le backend applique plusieurs validations avant d'appeler la blockchain:

- verification des champs obligatoires;
- verification des roles on-chain;
- verification du groupe cible;
- verification de la presence du fichier;
- verification de la coherence adresse/cle privee;
- verification de l'existence locale de l'annonce ou du document;
- verification que l'annonce est accessible au groupe de l'etudiant.

Cette validation reduit les erreurs utilisateur et evite d'envoyer inutilement des transactions qui seraient refusees par les smart contracts.

#### 19.14 Gestion des hashes

Le service `hash.service.js` calcule les empreintes cryptographiques. Deux cas sont geres:

- `hashText(text)`: hash d'une annonce textuelle;
- `hashBuffer(buffer)`: hash d'un fichier.

Le resultat est utilise comme `bytes32` dans les contrats. En pratique, le backend transmet une chaine hexadecimale compatible avec le format attendu.

Propriete importante:

```text
same input  -> same hash
changed input -> different hash
```

Cela permet de detecter toute modification d'un document ou d'une annonce.

#### 19.15 Details du filtrage par groupe

Une information est visible si:

```text
targetGroup == userGroup OR targetGroup == "all"
```

Exemples:

| Groupe utilisateur | targetGroup annonce | Visible |
|---|---|---|
| `MF1` | `MF1` | Oui |
| `MF1` | `MF2` | Non |
| `MF1` | `all` | Oui |
| `MF2` | `MF1` | Non |
| `MF2` | `all` | Oui |

Ce filtrage est applique cote backend. Le frontend ne doit pas etre considere comme une barriere de securite fiable, car le code client peut etre inspecte ou modifie par l'utilisateur.

#### 19.16 Fonctionnement technique du RAG simplifie

Le module RAG utilise une recherche lexicale:

1. La question est convertie en minuscules.
2. Elle est decoupee en tokens.
3. Les stop words sont supprimes.
4. Les mots au pluriel sont normalises simplement.
5. Chaque document accessible est transforme en ensemble de tokens.
6. Le score correspond au nombre de tokens de la question presents dans l'enregistrement.
7. Les resultats avec score positif sont tries.
8. Les trois premiers sont utilises comme contexte.

Formule simplifiee:

```text
score(record, question) = count(token in questionTokens where token in recordTokens)
```

Ce mecanisme est simple mais explicable. Il est adapte a un MVP, car il permet de demontrer le principe du RAG sans dependance externe.

#### 19.17 Stockage on-chain vs off-chain

| Donnee | Stockage | Justification |
|---|---|---|
| Role utilisateur | On-chain | Besoin de confiance et d'audit |
| Groupe utilisateur | On-chain | Controle d'acces verifiable |
| Contenu d'annonce | Off-chain | Texte potentiellement long |
| Hash d'annonce | On-chain | Preuve d'integrite |
| Fichier document | Off-chain | Donnee volumineuse |
| Hash document | On-chain | Verification d'integrite |
| Accuse de reception | On-chain | Preuve horodatee |

Cette repartition est un principe classique des DApps: ne stocker on-chain que les donnees qui necessitent une garantie forte.

#### 19.18 Analyse des smart contracts au niveau securite

Les protections principales sont:

- `require(account != address(0))` pour eviter les adresses nulles;
- `require(bytes(...).length > 0)` pour eviter les champs vides;
- `onlyAdmin` pour la gestion des roles;
- `onlyProfessor` pour publier ou enregistrer;
- `onlyStudent` pour accuser reception;
- mapping anti-doublon pour les documents;
- mapping anti-doublon pour les accusés de reception.

Limites techniques:

- les chaines `category` et `targetGroup` ne sont pas enumerees on-chain;
- le contrat `AcknowledgmentLog` ne verifie pas que l'annonce existe dans `AnnouncementLog`;
- le controle de groupe pour l'accuse de reception est effectue cote backend, pas directement dans le contrat;
- les contrats ne prevoient pas de suppression ni mise a jour, par choix d'immutabilite.

#### 19.19 Complexite et couts blockchain

Les operations `read` sont gratuites lorsqu'elles sont appelees localement, car elles ne modifient pas l'etat de la blockchain. Les operations `write` creent une transaction et consomment du gas.

| Operation | Type | Cout |
|---|---|---|
| `isProfessor` | read | Gratuit |
| `getUserGroup` | read | Gratuit |
| `publishAnnouncement` | write | Gas |
| `registerDocument` | write | Gas |
| `acknowledge` | write | Gas |
| `verifyDocument` | read | Gratuit |

Sur Hardhat local, le gas n'a pas de cout reel. Sur un testnet ou mainnet, il faudrait optimiser davantage les donnees stockees.

#### 19.20 Contraintes de production

Pour une mise en production, il faudrait traiter plusieurs points:

- gestion securisee des secrets;
- rotation des cles;
- limitation du taux de requetes API;
- validation stricte des types et formats;
- logs applicatifs;
- monitoring du noeud RPC;
- migrations de base de donnees;
- strategie de re-deploiement des contrats;
- gestion des versions d'ABI;
- sauvegarde des documents;
- politique de confidentialite.

#### 19.21 Proposition d'amelioration technique: signature MetaMask

Une amelioration importante serait d'ajouter un challenge signe:

1. Le frontend demande un nonce au backend.
2. L'utilisateur signe le nonce avec MetaMask.
3. Le backend verifie la signature.
4. Le backend identifie l'adresse reelle du signataire.
5. Le backend applique les controles de role.

Pseudo-flux:

```text
GET /api/auth/nonce?address=0x...
<- nonce

MetaMask personal_sign(nonce)

POST /api/auth/verify
{
  "address": "0x...",
  "signature": "0x..."
}
```

Cette approche permettrait de prouver que l'utilisateur controle vraiment le wallet annonce.

#### 19.22 Proposition d'amelioration technique: IPFS

Pour les documents, une evolution naturelle serait IPFS:

1. Le professeur upload un document.
2. Le backend ou le client l'envoie sur IPFS.
3. IPFS retourne un CID.
4. Le smart contract stocke le hash et le CID.
5. L'etudiant peut recuperer le document par CID.

Structure possible:

```solidity
struct Document {
    uint256 id;
    bytes32 fileHash;
    string ipfsCid;
    string fileName;
    string targetGroup;
    uint256 timestamp;
    address uploader;
}
```

Cela rendrait le stockage des documents plus decentralise.

#### 19.23 Proposition d'amelioration technique: base de donnees

Le stockage JSON pourrait etre remplace par une base de donnees relationnelle. Exemple de tables:

```text
users(id, wallet_address, role, group_name, created_at)
announcements(id, on_chain_id, publisher_address, content, content_hash, category, target_group, transaction_hash, created_at)
documents(id, on_chain_id, uploader_address, original_name, file_name, file_hash, target_group, transaction_hash, created_at)
acknowledgments(id, announcement_id, student_address, transaction_hash, timestamp)
```

Avantages:

- meilleure concurrence;
- recherche plus efficace;
- contraintes d'unicite;
- sauvegardes;
- audit;
- pagination.

#### 19.24 Observabilite et debogage

Pendant le developpement, plusieurs commandes sont utiles:

```bash
curl http://127.0.0.1:3000/api/health
```

```bash
curl -X POST http://127.0.0.1:8545 \
  -H "Content-Type: application/json" \
  --data '{"jsonrpc":"2.0","method":"eth_chainId","params":[],"id":1}'
```

```bash
npm test
```

```bash
npm run deploy
```

Les erreurs frequentes sont:

| Erreur | Cause probable | Correction |
|---|---|---|
| Backend non joignable | Serveur arrete | Relancer `node src/server.js` |
| RPC non joignable | Hardhat node arrete | Relancer `npm run node` |
| Mauvaise adresse professor | Mauvais compte MetaMask | Selectionner `0x709979...` |
| Cle backend incorrecte | `.env` mal configure | Corriger `PROFESSOR_PRIVATE_KEY` |
| Contract config not found | Contrats non deployes | Executer `npm run deploy` |

### 20. Conclusion

Le projet **Decentralised Academic Assistant** montre comment la blockchain peut etre utilisee pour renforcer la confiance dans un contexte academique. Les smart contracts garantissent la tracabilite des roles, des annonces, des documents et des accusés de reception. Le backend facilite l'integration entre le frontend et la blockchain, tandis que l'interface web rend le systeme accessible aux utilisateurs.

Malgre ses limites de MVP, l'application met en place les bases d'un systeme academique plus transparent et verifiable. Elle demontre l'interet d'associer blockchain, gestion des identites, verification cryptographique et assistant intelligent pour ameliorer la communication entre professeurs et etudiants.
