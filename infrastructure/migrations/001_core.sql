CREATE EXTENSION IF NOT EXISTS postgis;
CREATE SCHEMA trippath;
REVOKE ALL ON SCHEMA trippath FROM PUBLIC;

CREATE TABLE trippath.profiles (
  id uuid PRIMARY KEY,
  username text NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9_]{3,30}$'),
  display_name text NOT NULL CHECK (length(display_name) BETWEEN 1 AND 80),
  visibility text NOT NULL DEFAULT 'public' CHECK (visibility IN ('private', 'public'))
);

CREATE TABLE trippath.trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES trippath.profiles(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES trippath.trips(id) ON DELETE SET NULL,
  title text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  start_date date,
  end_date date,
  experience text NOT NULL DEFAULT 'planned' CHECK (experience IN ('planned', 'in_progress', 'completed')),
  visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'public')),
  publication text NOT NULL DEFAULT 'draft' CHECK (publication IN ('draft', 'published', 'archived')),
  travelers smallint NOT NULL DEFAULT 1 CHECK (travelers BETWEEN 1 AND 100),
  currency char(3) NOT NULL DEFAULT 'USD',
  share_expenses boolean NOT NULL DEFAULT false,
  expenses_complete boolean NOT NULL DEFAULT false,
  version integer NOT NULL DEFAULT 0 CHECK (version >= 0),
  updated_at timestamptz(3) NOT NULL DEFAULT now(),
  published_at timestamptz(3),
  search_words tsvector GENERATED ALWAYS AS (
    to_tsvector('simple', title || ' ' || city || ' ' || country || ' ' || description)
  ) STORED,
  CHECK (start_date IS NULL OR end_date IS NULL OR start_date <= end_date),
  CHECK (publication <> 'published' OR published_at IS NOT NULL)
);

CREATE INDEX trips_author_idx ON trippath.trips(author_id, updated_at DESC);
CREATE INDEX trips_parent_idx ON trippath.trips(parent_id);
CREATE INDEX trips_feed_idx ON trippath.trips(published_at DESC, id DESC)
  WHERE publication = 'published' AND visibility = 'public';
CREATE INDEX trips_search_idx ON trippath.trips USING gin(search_words)
  WHERE publication = 'published' AND visibility = 'public';

CREATE TABLE trippath.days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id uuid NOT NULL REFERENCES trippath.trips(id) ON DELETE CASCADE,
  position smallint NOT NULL CHECK (position > 0),
  title text NOT NULL DEFAULT '',
  UNIQUE (trip_id, position)
);

CREATE TABLE trippath.stops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day_id uuid NOT NULL REFERENCES trippath.days(id) ON DELETE CASCADE,
  position smallint NOT NULL CHECK (position > 0),
  name text NOT NULL CHECK (length(name) > 0),
  category text NOT NULL CHECK (category IN ('attraction', 'museum', 'restaurant', 'cafe', 'hotel', 'hostel', 'beach', 'nature', 'shopping', 'transportation', 'entertainment', 'other')),
  visit_time time,
  coordinates geography(point, 4326),
  notes text NOT NULL DEFAULT '',
  rating smallint CHECK (rating BETWEEN 1 AND 10),
  sensitive boolean NOT NULL DEFAULT false,
  UNIQUE (day_id, position)
);
CREATE INDEX stops_spatial_idx ON trippath.stops USING gist(coordinates);

CREATE TABLE trippath.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id uuid NOT NULL REFERENCES trippath.trips(id) ON DELETE CASCADE,
  position smallint NOT NULL CHECK (position > 0),
  category text NOT NULL CHECK (category IN ('accommodation', 'food', 'transportation', 'activities', 'shopping', 'entrance_fees', 'other')),
  amount_minor integer NOT NULL CHECK (amount_minor BETWEEN 0 AND 100000000),
  UNIQUE (trip_id, position)
);

CREATE TABLE trippath.saved_trips (
  user_id uuid NOT NULL REFERENCES trippath.profiles(id) ON DELETE CASCADE,
  trip_id uuid NOT NULL REFERENCES trippath.trips(id) ON DELETE CASCADE,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, trip_id)
);
CREATE INDEX saved_trips_trip_idx ON trippath.saved_trips(trip_id);
