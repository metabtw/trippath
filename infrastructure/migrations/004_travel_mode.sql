ALTER TABLE trippath.days ADD COLUMN completed boolean NOT NULL DEFAULT false;
ALTER TABLE trippath.stops ADD COLUMN visit_status text NOT NULL DEFAULT 'pending'
  CHECK (visit_status IN ('pending', 'visited', 'skipped'));
