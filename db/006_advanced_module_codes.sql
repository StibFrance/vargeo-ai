-- Extend the explicit whitelist without altering existing analyses or statuses.
ALTER TABLE analyses DROP CONSTRAINT IF EXISTS analyses_module_code_check;
ALTER TABLE analyses ADD CONSTRAINT analyses_module_code_check CHECK (module_code IN ('M1','M2','M3','M4','M5','M6','M7','M8','M9','M10','M11','M12','M13','M14','M15','M16','M17','M18','M19','M20'));
