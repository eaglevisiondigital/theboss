# Approved Discounts work, December 5, 2026

## Decision 19 · Home address for Near Me

Signed-in Discounts holders with active coverage can save their own U.S. street address in the Near Me profile. Each profile belongs to the signed-in person, including when coverage comes through a household. The holder can edit or remove the address. The profile does not authorize offers or extend purchased coverage.

The server uses the U.S. Census Geocoder when the holder chooses **Use my home address**. That action sends the four address fields shown in the profile and uses a single valid match rounded to two decimal places for the existing nearest-brand lookup. The request carries no account identifier. A failed or ambiguous match leaves device location and manual city search available. The server does not store the geocoder response or coordinates. [Census Geocoding Services API](https://geocoding.geo.census.gov/geocoder/Geocoding_Services_API.html)

Enable this adapter with the server-only `BOSS_DISCOUNTS_GEOCODER=us-census` setting on a designated instance that can reach `geocoding.geo.census.gov`. Use synthetic addresses in the owner-only preview. [App checks](../apps/platform/tests/discounts-discovery.test.ts) · [Database checks](../supabase/tests/phase8a_discounts_home_address.sql)

## Decision 32 · Emerald Coast launch and reviewer catalog

Emerald Coast, Florida is the approved launch and reviewer market for the one- or two-city catalog. The migration sets up the native `US / FL / Emerald Coast` market as inactive if it does not already exist. The owner-approved city selections, reviewer access, merchant locations, and offer terms are outstanding provisioning inputs. The seed contains no merchant or offer records and publishes no catalog. [Market migration](../supabase/migrations/20261205144526_discounts_emerald_coast_catalog.sql) · [Database checks](../supabase/tests/phase8a_discounts_home_address.sql) · [D10 decision walk](https://github.com/eaglevisiondigital/theboss/blob/b3c35b19a583573538d2284f7e4a6e8e4f25e38e/docs/NEXT12_4_DAVID_PACKAGE.md#L98-L100)
