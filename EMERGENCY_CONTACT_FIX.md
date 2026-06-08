# Emergency Contact Section - Issue Analysis & Fix

## Issue Summary

**Error**: "Cannot coerce the result to a single JSON object" when saving caregiver profile with emergency contact details.

**Symptoms**:

- Basic profile fields (name, phone) update successfully
- Emergency contact fields fail to save
- Error occurs on second API call (`/profiles/me/caregiver`)
- First update (`/profiles/me`) succeeds, second update fails

---

## Root Cause Analysis

### Backend Problem (Primary Issue)

The `updateOwnCaregiverProfile()` and `updateOwnHewProfile()` functions in [profile.service.ts](backend/src/modules/profiles/services/profile.service.ts) had two critical issues:

1. **Using `.update().single()` instead of `.upsert().single()`**
   - If the `caregiver_profiles` record doesn't exist, `.update()` returns 0 rows
   - `.single()` then tries to coerce 0 rows to a single object → error
   - Should use `.upsert()` to create the record if it doesn't exist

2. **Using `.select()` without specifying fields**
   - Generic `.select()` can return metadata that's not a JSON object
   - Causes Supabase to fail coercing to single object
   - Should specify exact fields needed

### How Caregiver Profiles Are Created

From [auth.service.ts](backend/src/modules/auth/services/auth.service.ts#L46):

```typescript
async function createExtensionProfile(userId: string, kebeleId: string, role: string, input: RegisterInput) {
  if (role === "caregiver") {
    const { error } = await supabase.from("caregiver_profiles").insert({
      profile_id: userId,
      // Other fields left null initially
    });
```

The caregiver_profiles record is created with only `profile_id` during registration. Other fields start as `null`.

---

## Solution Implemented

### 1. Fix `updateOwnCaregiverProfile()` Function

**File**: [backend/src/modules/profiles/services/profile.service.ts](backend/src/modules/profiles/services/profile.service.ts#L158-L189)

**Changes**:

- ✅ Changed `.update()` to `.upsert()` with `onConflict: "profile_id"`
- ✅ Added explicit field selection in `.select()`
- ✅ Now creates record if missing, updates if exists

**Before**:

```typescript
const { data, error } = await supabase
  .from("caregiver_profiles")
  .update(payload)
  .eq("profile_id", profileId)
  .select()
  .single();
```

**After**:

```typescript
const { data, error } = await supabase
  .from("caregiver_profiles")
  .upsert({ profile_id: profileId, ...payload }, { onConflict: "profile_id" })
  .select(
    "profile_id, household_id, emergency_contact_name, emergency_contact_phone, preferred_language, notes, created_at, updated_at",
  )
  .single();
```

### 2. Fix `updateOwnHewProfile()` Function

**File**: [backend/src/modules/profiles/services/profile.service.ts](backend/src/modules/profiles/services/profile.service.ts#L192-L223)

**Changes**:

- ✅ Changed `.update()` to `.upsert()` with `onConflict: "profile_id"`
- ✅ Added explicit field selection in `.select()`
- ✅ Kept duplicate code check (employee_code uniqueness)

---

## Emergency Contact Section Fields

### Caregiver Profile Extension Table

**Table**: `caregiver_profiles`

| Field                     | Type        | Nullable | Description                               |
| ------------------------- | ----------- | -------- | ----------------------------------------- |
| `profile_id`              | UUID        | ❌ No    | Foreign key to profiles(id) - Primary key |
| `household_id`            | UUID        | ✅ Yes   | Link to household (optional)              |
| `emergency_contact_name`  | Text        | ✅ Yes   | Name of emergency contact person          |
| `emergency_contact_phone` | Text        | ✅ Yes   | Phone number of emergency contact         |
| `preferred_language`      | Text        | ✅ Yes   | Caregiver's preferred language            |
| `notes`                   | Text        | ✅ Yes   | Additional notes about the caregiver      |
| `created_at`              | Timestamptz | ❌ No    | Timestamp of creation                     |
| `updated_at`              | Timestamptz | ❌ No    | Timestamp of last update                  |

### API Endpoints

**Update Caregiver Profile**

```
PUT /profiles/me/caregiver
```

**Request Body**:

```json
{
  "emergency_contact_name": "John Doe",
  "emergency_contact_phone": "+251912345678",
  "preferred_language": "Amharic",
  "notes": "Optional notes"
}
```

All fields are optional and nullable.

**Response**:

```json
{
  "success": true,
  "data": {
    "profile_id": "uuid",
    "household_id": null,
    "emergency_contact_name": "John Doe",
    "emergency_contact_phone": "+251912345678",
    "preferred_language": "Amharic",
    "notes": "Optional notes",
    "created_at": "2026-06-08T10:30:00Z",
    "updated_at": "2026-06-08T11:45:00Z"
  }
}
```

---

## Mobile App Implementation

### Edit Profile Screen Structure

**File**: [mobile/app/(main)/shared/edit-profile.tsx](<mobile/app/(main)/shared/edit-profile.tsx>)

#### Personal Information Section

- Full Name (text input)
- Phone Number (tel input)

#### Emergency Contact Section (Caregiver Only)

- Emergency Contact Name (text input)
- Emergency Contact Phone (tel input)
- Preferred Language (text input)

#### How It Saves

1. Calls `profileUpdate.mutateAsync()` for basic fields
2. Then calls `caregiverUpdate.mutateAsync()` for emergency contact fields
3. Both must succeed for complete update

**Code Flow**:

```typescript
// Step 1: Save basic profile
const res = await profileUpdate.mutateAsync({
  full_name: fullName.trim() || undefined,
  phone: phone.trim() || null,
  avatar_url: avatarUrl ?? undefined,
});

// Step 2: Save caregiver-specific fields
if (role === "caregiver") {
  await caregiverUpdate.mutateAsync({
    emergency_contact_name: emergencyContact.trim() || null,
    emergency_contact_phone: emergencyPhone.trim() || null,
    preferred_language: preferredLang.trim() || null,
  });
}
```

---

## Validation

### Backend Schema Validation

**File**: [backend/src/modules/profiles/schema/profile.schema.ts](backend/src/modules/profiles/schema/profile.schema.ts#L27-L32)

```typescript
export const updateMeCaregiverSchema = z.object({
  emergency_contact_name: z.string().max(255).nullish(),
  emergency_contact_phone: z.string().max(50).nullish(),
  preferred_language: z.string().max(50).nullish(),
  notes: z.string().max(1000).nullish(),
});
```

- Emergency contact name: max 255 characters
- Emergency contact phone: max 50 characters
- Preferred language: max 50 characters
- Notes: max 1000 characters
- All fields are optional/nullable

---

## Testing Checklist

- [ ] Create new caregiver account and test emergency contact save
- [ ] Login as existing caregiver and edit emergency contact fields
- [ ] Verify all fields update correctly
- [ ] Verify no error "Cannot coerce the result to a single JSON object"
- [ ] Verify basic profile fields still update correctly
- [ ] Verify emergency contact fields display when viewing profile

---

## Related Types & Schemas

### Backend Types

- [CaregiverProfileUpdate](backend/src/modules/caregivers/types/caregivers.types.ts#L11-L17)
- [CaregiverProfile](backend/src/modules/caregivers/types/caregivers.types.ts#L1-L9)

### Mobile API Types

- [updateMyCaregiverProfile](mobile/src/api/profiles.ts#L17-L23)

### Mobile Hooks

- [useCaregiverProfileUpdate](mobile/src/hooks/useProfileUpdate.ts#L36-L55)
