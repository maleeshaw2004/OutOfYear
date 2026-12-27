-- Keep existing records intact. Resolve any pre-existing duplicates before applying.
CREATE UNIQUE INDEX uk_units_floor_number_normalized
    ON units (floor_id, lower(btrim(unit_number)));

CREATE UNIQUE INDEX uk_buildings_property_code_normalized
    ON buildings (property_id, lower(btrim(block_code)))
    WHERE block_code IS NOT NULL AND btrim(block_code) <> '';
