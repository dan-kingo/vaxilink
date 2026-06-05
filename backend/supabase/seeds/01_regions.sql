BEGIN;

INSERT INTO public.regions (code, name, is_active)
VALUES
  ('1', 'Tigray', true),
  ('2', 'Afar', true),
  ('3', 'Amhara', true),
  ('4', 'Oromiya', true),
  ('5', 'SOMALE KILLIL', true),
  ('6', 'Benishangul Gumuz', true),
  ('7', 'SNNP', true),
  ('12', 'Gambella', true),
  ('13', 'Harari', true),
  ('14', 'Addis Abeba', true),
  ('15', 'Dredewa', true)
ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name,
    is_active = true;

COMMIT;
