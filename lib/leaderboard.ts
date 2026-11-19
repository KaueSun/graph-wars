// Group by stable identity, never display name: duplicate nicknames remain separate.
export const LEADERBOARD_SQL = `WITH totals AS (
  SELECT winner_id AS id, SUM(winner_score) AS score, COUNT(*) AS wins, MAX(finished_at) AS latest
  FROM rooms WHERE status='finished' AND winner_id IS NOT NULL AND winner_score>0 AND finished_at>=? GROUP BY winner_id
) SELECT COALESCE(
  (SELECT display_name FROM profiles WHERE 'user:' || user_id=totals.id),
  (SELECT display_name FROM guests WHERE 'guest:' || id=totals.id),
  (SELECT CASE WHEN host_id=totals.id THEN host_name ELSE guest_name END FROM rooms WHERE winner_id=totals.id AND finished_at=totals.latest LIMIT 1)
) AS displayName, (SELECT public_id FROM profiles WHERE 'user:' || user_id=totals.id) AS publicId, score, wins FROM totals ORDER BY score DESC,wins DESC,latest ASC LIMIT 20`;
