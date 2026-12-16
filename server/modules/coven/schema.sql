-- The Apothecary: herbs, oils, crystals, teas, candles. Shared household stock with restock flags.
CREATE TABLE coven_apothecary (
  id         TEXT PRIMARY KEY,
  section    TEXT NOT NULL CHECK (section IN ('Herbs','Oils & Resins','Crystals','Teas','Candles')),
  name       TEXT NOT NULL,
  note       TEXT,
  qty        TEXT,
  low        INTEGER NOT NULL DEFAULT 0 CHECK (low IN (0,1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX coven_apothecary_section ON coven_apothecary(section, name);

-- Starter stock (demo): edit or delete freely.
INSERT INTO coven_apothecary (id, section, name, note, qty, low, created_at, updated_at) VALUES
 ('apo_h1','Herbs','Mugwort','dreams, scrying (Monday)','1 jar',0,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_h2','Herbs','Rosemary','memory, protection, cleansing','1 jar',0,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_h3','Herbs','Rue','banishing, boundaries (Saturday)','small',1,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_h4','Herbs','Vervain','love, courage, blessing','1 bag',0,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_h5','Herbs','Nettle','protection, strength (Tuesday)','1 jar',0,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_h6','Herbs','Lavender','calm, sleep, peace','1 jar',1,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_o1','Oils & Resins','Frankincense','cleansing, consecration','1 vial',0,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_o2','Oils & Resins','Dragon''s blood resin','protection, power, Mars','1 jar',0,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_o3','Oils & Resins','Myrrh','banishing, healing, the dead','1 vial',1,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_o4','Oils & Resins','Patchouli','grounding, Saturn, money','1 vial',0,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_c1','Crystals','Black tourmaline','protection, shielding','3',0,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_c2','Crystals','Bloodstone','courage, warrior stone','1',0,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_c3','Crystals','Garnet','vitality, devotion, Mars','2',0,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_c4','Crystals','Moonstone','intuition, Moon day','1',0,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_c5','Crystals','Obsidian','truth, banishing, shadow','2',0,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_t1','Teas','Chamomile','rest, calm','1 box',0,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_t2','Teas','Peppermint','focus, clarity','1 box',1,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_t3','Teas','Hibiscus & rose','Venus, heart','1 tin',0,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_k1','Candles','Black tapers','banishing, Saturn, protection','6',0,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_k2','Candles','Red tapers','courage, Mars, passion','4',1,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_k3','Candles','White pillars','Moon, cleansing, all-purpose','2',0,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z'),
 ('apo_k4','Candles','Gold votives','Sun, success, Sunday','8',0,'2026-12-15T00:00:00.000Z','2026-12-15T00:00:00.000Z');
