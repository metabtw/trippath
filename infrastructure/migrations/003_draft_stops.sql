ALTER TABLE trippath.stops DROP CONSTRAINT stops_name_check;
ALTER TABLE trippath.stops ADD CONSTRAINT stops_name_length CHECK (length(name) <= 120);
