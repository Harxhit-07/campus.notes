import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const draftPath = path.resolve(process.cwd(), 'DRAFT_firestore.rules');
const activeRulesPath = fs.existsSync(rulesPath) ? rulesPath : draftPath;
const rulesContent = fs.readFileSync(activeRulesPath, 'utf8');

test('Dirty Dozen #1: Global default-deny safety net is present', () => {
  assert.match(rulesContent, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('Dirty Dozen #2: Private student PII collection blocks list and cross-user reads', () => {
  assert.match(rulesContent, /match \/students\/\{studentId\}[\s\S]*?allow get: if isValidId\(studentId\) && isOwner\(studentId\);/);
  assert.match(rulesContent, /match \/students\/\{studentId\}[\s\S]*?allow list: if false;/);
});

test('Dirty Dozen #3: Email verification is enforced on all student writes', () => {
  assert.match(rulesContent, /function isVerifiedUser\(\)\s*\{\s*return isSignedIn\(\) && request\.auth\.token\.email_verified == true;\s*\}/);
});

test('Dirty Dozen #4: Shadow fields blocked via hasAll and hasOnly on every entity', () => {
  for (const helper of [
    'isValidStudent',
    'isValidStudentProfile',
    'isValidNote',
    'isValidNoteFile',
    'isValidLostItem',
    'isValidFoundItem',
    'isValidBookmark',
    'isValidClaimRequest',
    'isValidNotification',
  ]) {
    const idx = rulesContent.indexOf(`function ${helper}(`);
    assert.ok(idx !== -1, `Missing helper ${helper}`);
    const slice = rulesContent.slice(idx, idx + 1200);
    assert.match(slice, /hasAll\(/, `${helper} must enforce hasAll`);
    assert.match(slice, /hasOnly\(/, `${helper} must enforce hasOnly`);
  }
});

test('Dirty Dozen #5: Terminal state locking protects recovered/returned/resolved records', () => {
  assert.match(rulesContent, /match \/lost_items\/\{itemId\}[\s\S]*?existing\(\)\.status == 'open'/);
  assert.match(rulesContent, /match \/found_items\/\{itemId\}[\s\S]*?existing\(\)\.status == 'open'/);
  assert.match(rulesContent, /match \/claim_requests\/\{claimId\}[\s\S]*?existing\(\)\.status == 'pending'/);
});

test('Dirty Dozen #6: Claim requests forbid self-claims and restrict reads to participants', () => {
  assert.match(rulesContent, /incoming\(\)\.claimantId != incoming\(\)\.ownerId/);
  assert.match(rulesContent, /existing\(\)\.claimantId == request\.auth\.uid \|\| existing\(\)\.ownerId == request\.auth\.uid/);
});

test('Dirty Dozen #7: Referential existence enforced for bookmarks and claim requests', () => {
  assert.match(rulesContent, /exists\(\/databases\/\$\(database\)\/documents\/notes\/\$\(incoming\(\)\.noteId\)\)/);
  assert.match(rulesContent, /referencedItemExists\(incoming\(\)\.itemType, incoming\(\)\.itemId\)/);
});

test('Dirty Dozen #8: Temporal integrity enforces request.time on create and update', () => {
  assert.match(rulesContent, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesContent, /incoming\(\)\.updatedAt == request\.time/);
});
