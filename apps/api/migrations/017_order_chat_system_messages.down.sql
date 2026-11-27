-- Los mensajes de sistema no tienen remitente humano; se eliminan para poder
-- restaurar la restricción original.
DELETE FROM messages WHERE sender_id IS NULL OR is_system = TRUE;

ALTER TABLE messages
  DROP COLUMN IF EXISTS is_system;

ALTER TABLE messages
  ALTER COLUMN sender_id SET NOT NULL;
