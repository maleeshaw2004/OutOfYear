INSERT INTO maintenance_categories (name)
VALUES ('Plumbing'), ('Electrical'), ('Cleaning'), ('Furniture'), ('Appliances'), ('Air Conditioning'), ('Other')
ON CONFLICT (lower(btrim(name))) DO NOTHING;
