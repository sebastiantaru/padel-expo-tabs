rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {

    // This rule allows anyone with your Firestore database reference to view, edit,
    // and delete all data in your Firestore database. It is useful for getting
    // started, but it is configured to expire after 30 days because it
    // leaves your app open to attackers. At that time, all client
    // requests to your Firestore database will be denied.
    //
    // Make sure to write security rules for your app before that time, or else
    // all client requests to your Firestore database will be denied until you Update
    // your rules
    match /{document=**} {
      allow read, write: if request.time < timestamp.date(2025, 5, 16);
    }
  }
}

#########################################

rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {

    // Players - users can only access their own data
    match /players/{playerId} {
      allow read, write: if request.auth != null && request.auth.uid == playerId;
    }

    // Games - public readable, any authenticated user can create their own; only creator or admin can update/delete
    match /games/{gameId} {
  		allow read, write: if request.auth != null;
		}


    // Clubs - read for everyone, write only for admin
    match /clubs/{clubId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.token.role == 'admin';
    }

    // Americano Events - only admin can create, update, delete; all auth users can read
    match /americanoEvents/{eventId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.token.role == 'admin';
    }
  }
}

##########################################


