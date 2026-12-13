ALTER TABLE trippath.trips
  ADD COLUMN country_key text NOT NULL DEFAULT '',
  ADD COLUMN city_key text NOT NULL DEFAULT '';

UPDATE trippath.trips SET
  country_key = trim(BOTH '-' FROM regexp_replace(lower(country), '[^[:alnum:]]+', '-', 'g')),
  city_key = trim(BOTH '-' FROM regexp_replace(lower(city), '[^[:alnum:]]+', '-', 'g'));

CREATE INDEX trips_destination_idx ON trippath.trips(country_key, city_key, published_at DESC, id DESC)
  WHERE publication = 'published' AND visibility = 'public';

ALTER TABLE trippath.days DROP CONSTRAINT days_trip_id_position_key;
ALTER TABLE trippath.days ADD CONSTRAINT days_trip_position_key
  UNIQUE (trip_id, position) DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE trippath.stops DROP CONSTRAINT stops_day_id_position_key;
ALTER TABLE trippath.stops ADD CONSTRAINT stops_day_position_key
  UNIQUE (day_id, position) DEFERRABLE INITIALLY DEFERRED;
