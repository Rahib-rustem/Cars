-- Ensure pending_profile JSON always exposes coverPhotoUrls when only coverPhotoUrl was stored.
UPDATE dealers
SET pending_profile = jsonb_set(
    pending_profile,
    '{coverPhotoUrls}',
    CASE
        WHEN jsonb_typeof(pending_profile->'coverPhotoUrls') = 'array'
             AND jsonb_array_length(pending_profile->'coverPhotoUrls') > 0
            THEN pending_profile->'coverPhotoUrls'
        WHEN pending_profile ? 'coverPhotoUrl'
             AND nullif(btrim(pending_profile->>'coverPhotoUrl'), '') IS NOT NULL
            THEN jsonb_build_array(pending_profile->'coverPhotoUrl')
        ELSE '[]'::jsonb
    END,
    true
)
WHERE pending_profile IS NOT NULL
  AND (
      pending_profile->'coverPhotoUrls' IS NULL
      OR jsonb_typeof(pending_profile->'coverPhotoUrls') <> 'array'
      OR jsonb_array_length(COALESCE(pending_profile->'coverPhotoUrls', '[]'::jsonb)) = 0
  );
