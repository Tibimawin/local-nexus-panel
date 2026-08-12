# Plan - Add Notifications to Security Rules

The user is experiencing a "Missing or insufficient permissions" error when trying to send notifications from the Admin Panel. This is because the Firestore Security Rules do not explicitly allow the Admin to write to the `notifications` collection. I will provide the updated rules and also ensure the collection is listed in the configurations page.

## Proposed Changes

### Firestore Security Rules
- Add a rule for the `notifications` collection.
- Allow public read access (so the mobile app can show notifications).
- Allow write access only for users with the `admin` role.

### Administrative Panel
- Update `src/routes/configuracoes.tsx` to include `notifications` in the list of monitored collections.

## Technical Details

### New Security Rule Block
```javascript
    // Notificações: Leitura pública, escrita apenas por admins
    match /notifications/{notificationId} {
      allow read: if true;
      allow write: if isAdmin();
    }
```

### File Updates
- `src/routes/configuracoes.tsx`: Add "notifications" to the array of strings in the "Coleções esperadas no Firestore" card.
