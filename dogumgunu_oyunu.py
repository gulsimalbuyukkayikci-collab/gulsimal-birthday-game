"""
🎮 ANTİGRAVİTY - DOĞUM GÜNÜ OYUNU (MARİO EVRENİ)
Gereksinim: pip install pygame
Çalıştır:   python dogumgunu_oyunu.py
"""

import pygame
import sys
import math
import random
import array

pygame.init()
pygame.mixer.init(frequency=22050, size=-16, channels=1)

W, H = 900, 600
screen = pygame.display.set_mode((W, H))
pygame.display.set_caption("Süper Gülşimal Macerası 🎂")
clock = pygame.time.Clock()
FPS = 60

# ── Renkler ──────────────────────────────────────────────────────────────────
BG_TOP     = (13,  6,  48)
BG_BOT     = (26, 10,  46)
GROUND_COL = (45, 26,  80)
BLOCK_COL  = (180, 80,  40)
BRICK_BORDER = (220, 110, 60)
QUESTION_COL = (241, 196, 15)
QUESTION_BORDER = (243, 156, 18)
GOLD       = (255, 215,  0)
RED        = (220,  50, 50)
WHITE      = (255, 255, 255)
BLACK      = (0,   0,   0)
GRASS_COL  = (76, 175, 80)

# ── Font ──────────────────────────────────────────────────────────────────────
def load_font(size):
    try:
        return pygame.font.SysFont("couriernew", size, bold=True)
    except:
        return pygame.font.SysFont("monospace", size, bold=True)

font_sm  = load_font(12)
font_md  = load_font(18)
font_lg  = load_font(26)
font_xl  = load_font(36)

# ── Retro Ses Sentezleyici (8-bit Synthesized SFX) ───────────────────────────
def make_synth_sound(freq_start, freq_end, duration_ms, wave_type="square"):
    try:
        sample_rate = 22050
        num_samples = int(sample_rate * (duration_ms / 1000.0))
        buf = array.array('h', [0] * num_samples)
        
        for i in range(num_samples):
            t = i / float(sample_rate)
            frac = i / float(num_samples)
            freq = freq_start * (1.0 - frac) + freq_end * frac
            
            phase = 2.0 * math.pi * freq * t
            if wave_type == "sine":
                val = math.sin(phase)
            elif wave_type == "square":
                val = 1.0 if math.sin(phase) >= 0 else -1.0
            elif wave_type == "sawtooth":
                val = 2.0 * (t * freq - math.floor(t * freq + 0.5))
            else:
                val = math.sin(phase)
                
            env = 1.0 - frac
            buf[i] = int(val * env * 12000)
            
        return pygame.mixer.Sound(buffer=buf)
    except:
        return pygame.mixer.Sound(buffer=array.array('h', [0] * 100))

def make_coin_sound():
    try:
        sample_rate = 22050
        duration_ms = 250
        num_samples = int(sample_rate * (duration_ms / 1000.0))
        buf = array.array('h', [0] * num_samples)
        
        for i in range(num_samples):
            t = i / float(sample_rate)
            if i < num_samples // 3:
                freq = 987.77  # B5
            else:
                freq = 1318.51 # E6
                
            val = 1.0 if math.sin(2.0 * math.pi * freq * t) >= 0 else -1.0
            env = 1.0 - (i / float(num_samples))
            buf[i] = int(val * env * 8000)
            
        return pygame.mixer.Sound(buffer=buf)
    except:
        return pygame.mixer.Sound(buffer=array.array('h', [0] * 100))

def make_mushroom_sound():
    try:
        sample_rate = 22050
        duration_ms = 400
        num_samples = int(sample_rate * (duration_ms / 1000.0))
        buf = array.array('h', [0] * num_samples)
        
        for i in range(num_samples):
            t = i / float(sample_rate)
            # rising sound effect
            freq = 330 + (i % (sample_rate // 10)) * 2
            val = math.sin(2.0 * math.pi * freq * t)
            buf[i] = int(val * 8000)
            
        return pygame.mixer.Sound(buffer=buf)
    except:
        return pygame.mixer.Sound(buffer=array.array('h', [0] * 100))

# SFX Tanımları
sound_jump  = make_synth_sound(150, 600, 150, "square")
sound_shoot = make_synth_sound(800, 200, 100, "sawtooth")
sound_stomp = make_synth_sound(120, 40, 150, "sawtooth")
sound_hurt  = make_synth_sound(300, 60, 300, "square")
sound_coin  = make_coin_sound()
sound_grow  = make_mushroom_sound()

# Physics
GRAVITY = 0.6
JUMP_V  = -14
LEVEL_WIDTH = 3600
GROUND_Y = H - 100

# Düşmanlar
ENEMIES = [
    {
        "name"  : "CINPOP",
        "desc"  : "ATES CINI",
        "color" : (255, 69,  0),
        "pc"    : (255, 120, 30),
        "hp"    : 2,
        "emoji" : "👾",
        "speed" : 1.2,
        "fire"  : 100,
    },
    {
        "name"  : "GÜLSIMALADES",
        "desc"  : "CANAVAR GÜLSIMAL",
        "color" : (155, 89, 182),
        "pc"    : (142, 68, 173),
        "hp"    : 3,
        "emoji" : "🧌",
        "speed" : 1.5,
        "fire"  : 80,
    },
    {
        "name"  : "ALI HOCA\n(YBS mi Bilgisayar Müh?)",
        "desc"  : "SORU SORDURAN HOCA",
        "color" : (46, 204, 113),
        "pc"    : (39, 174, 96),
        "hp"    : 4,
        "emoji" : "🎓",
        "speed" : 1.8,
        "fire"  : 65,
    },
]

# ──────────────────────────────────────────────────────────────────────────────
# Gülşimal - Hijab & Cap Mario Sprite Çizimi
# ──────────────────────────────────────────────────────────────────────────────
def draw_mario(surf, x, y, facing, invincible, frame, is_big):
    if invincible > 0 and (invincible // 5) % 2 == 0:
        return
    
    # Boyut belirle (Büyük ve küçük Mario)
    w, h = (40, 68) if is_big else (32, 54)
    flip = facing < 0
    tmp = pygame.Surface((w, h), pygame.SRCALPHA)

    sh = h / 54.0
    sw = w / 32.0

    # 1. Tulum ve Ayaklar
    leg = int(math.sin(frame * 0.35) * 4 * sh)
    pygame.draw.rect(tmp, (90, 50, 10), (int(2*sw), int(46*sh), int(10*sw), int(8*sh)))
    pygame.draw.rect(tmp, (90, 50, 10), (int(20*sw), int(46*sh), int(10*sw), int(8*sh)))

    # Mavi tulum (Blue overalls)
    pygame.draw.rect(tmp, (41, 128, 185), (int(5*sw), int(26*sh), int(22*sw), int(20*sh)))
    # Askılar (Straps)
    pygame.draw.rect(tmp, (41, 128, 185), (int(7*sw), int(20*sh), int(4*sw), int(6*sh)))
    pygame.draw.rect(tmp, (41, 128, 185), (int(21*sw), int(20*sh), int(4*sw), int(6*sh)))
    # Sarı düğmeler (Buttons)
    pygame.draw.circle(tmp, GOLD, (int(9*sw), int(28*sh)), int(2*sw))
    pygame.draw.circle(tmp, GOLD, (int(23*sw), int(28*sh)), int(2*sw))

    # Kırmızı Kazak / Kollar (Red sleeves)
    pygame.draw.rect(tmp, (200, 0, 0), (int(5*sw), int(18*sh), int(22*sw), int(8*sh)))
    pygame.draw.rect(tmp, (200, 0, 0), (int(1*sw), int(20*sh), int(5*sw), int(12*sh)))
    pygame.draw.rect(tmp, (200, 0, 0), (int(26*sw), int(20*sh), int(5*sw), int(12*sh)))
    # Beyaz eldivenler (Gloves)
    pygame.draw.circle(tmp, WHITE, (int(3*sw), int(30*sh)), int(3*sw))
    pygame.draw.circle(tmp, WHITE, (int(29*sw), int(30*sh)), int(3*sw))

    # 2. Yeşil Başörtüsü / Hijab (Green headscarf matching the screenshot)
    hijab_color = (46, 117, 89) # Güzel bir yeşil tonu
    pygame.draw.ellipse(tmp, hijab_color, (int(3*sw), int(2*sh), int(26*sw), int(22*sh)))
    pygame.draw.rect(tmp, hijab_color, (int(5*sw), int(16*sh), int(22*sw), int(8*sh))) # Boyun kısmı

    # 3. Yüz (Başörtüsünün içindeki sevimli çehre)
    pygame.draw.ellipse(tmp, (255, 200, 160), (int(7*sw), int(5*sh), int(18*sw), int(14*sh)))

    # Gözler
    eye_y = int(10*sh)
    pygame.draw.circle(tmp, (75, 45, 15), (int(11*sw), eye_y), int(2*sw)) # Kahverengi gözler
    pygame.draw.circle(tmp, (75, 45, 15), (int(21*sw), eye_y), int(2*sw))
    pygame.draw.circle(tmp, WHITE, (int(11*sw), eye_y), int(0.5*sw))
    pygame.draw.circle(tmp, WHITE, (int(21*sw), eye_y), int(0.5*sw))

    # Gülümseme
    pygame.draw.arc(tmp, (180, 50, 50), (int(11*sw), int(11*sh), int(10*sw), int(5*sh)), math.pi, 2*math.pi, 2)

    # 4. Kırmızı Mario Şapkası (Önünde Beyaz M Amblemi ile)
    pygame.draw.ellipse(tmp, (200, 0, 0), (int(5*sw), int(-2*sh), int(22*sw), int(8*sh)))
    pygame.draw.rect(tmp, (200, 0, 0), (int(3*sw), int(2*sh), int(26*sw), int(3*sh))) # Vizör
    # Beyaz Logo Dairesi
    pygame.draw.circle(tmp, WHITE, (int(16*sw), int(2*sh)), int(4*sw))
    # Kırmızı 'M' harfi
    font_m = pygame.font.SysFont("couriernew", int(8*sh), bold=True)
    txt_m = font_m.render("M", True, RED)
    tmp.blit(txt_m, (int(13.5*sw), int(-2.5*sh)))

    if flip:
        tmp = pygame.transform.flip(tmp, True, False)
    surf.blit(tmp, (x, y))

# ──────────────────────────────────────────────────────────────────────────────
# Düşman Çizimi (Görsel olarak Goomba ve Mario Evrenine Yakınlaştırılmış)
# ──────────────────────────────────────────────────────────────────────────────
def draw_enemy(surf, enemy, frame, camera_x):
    ex, ey = int(enemy["x"] - camera_x), int(enemy["y"])
    ew, eh = 48, 48
    bounce = int(math.sin(frame * 0.1) * 3)

    # Canavarların Mario temalı çizimleri
    if enemy["data"]["name"].startswith("CINPOP"):
        # Popcorn ve Goomba karışımı sevimli kırmızı yaratık
        pygame.draw.ellipse(surf, RED, (ex, ey + bounce, ew, eh))
        # Ayaklar
        pygame.draw.rect(surf, BLACK, (ex + 8, ey + bounce + eh - 6, 12, 8), border_radius=3)
        pygame.draw.rect(surf, BLACK, (ex + 28, ey + bounce + eh - 6, 12, 8), border_radius=3)
        # Gözler
        pygame.draw.circle(surf, WHITE, (ex + 16, ey + bounce + 16), 6)
        pygame.draw.circle(surf, WHITE, (ex + 32, ey + bounce + 16), 6)
        pygame.draw.circle(surf, BLACK, (ex + 16, ey + bounce + 16), 3)
        pygame.draw.circle(surf, BLACK, (ex + 32, ey + bounce + 16), 3)
        # Ağız dişler
        pygame.draw.line(surf, WHITE, (ex + 16, ey + bounce + 28), (ex + 32, ey + bounce + 28), 3)
    elif enemy["data"]["name"].startswith("GÜLSIMALADES"):
        # Mor renkte wishbone şeklinde boynuzları olan Goomba tarzı canavar
        pygame.draw.ellipse(surf, (155, 89, 182), (ex, ey + bounce, ew, eh))
        # Boynuzlar
        pygame.draw.line(surf, (142, 68, 173), (ex + 12, ey + bounce), (ex + 4, ey + bounce - 8), 4)
        pygame.draw.line(surf, (142, 68, 173), (ex + 36, ey + bounce), (ex + 44, ey + bounce - 8), 4)
        # Ayaklar
        pygame.draw.rect(surf, (75, 30, 90), (ex + 6, ey + bounce + eh - 6, 14, 8), border_radius=3)
        pygame.draw.rect(surf, (75, 30, 90), (ex + 28, ey + bounce + eh - 6, 14, 8), border_radius=3)
        # Gözler
        pygame.draw.circle(surf, WHITE, (ex + 15, ey + bounce + 18), 7)
        pygame.draw.circle(surf, WHITE, (ex + 33, ey + bounce + 18), 7)
        pygame.draw.circle(surf, BLACK, (ex + 15, ey + bounce + 18), 3)
        pygame.draw.circle(surf, BLACK, (ex + 33, ey + bounce + 18), 3)
    else:
        # Ali Hoca: Yeşil kıyafetli bilge akademi canavarı, başında mezuniyet kepi
        pygame.draw.ellipse(surf, (46, 204, 113), (ex, ey + bounce, ew, eh))
        # Mezuniyet Kepi (Academic cap)
        pygame.draw.polygon(surf, BLACK, [(ex + 8, ey + bounce), (ex + 24, ey + bounce - 8), (ex + 40, ey + bounce), (ex + 24, ey + bounce + 4)])
        # Gözlükler
        pygame.draw.rect(surf, GOLD, (ex + 10, ey + bounce + 14, 12, 10), 2)
        pygame.draw.rect(surf, GOLD, (ex + 26, ey + bounce + 14, 12, 10), 2)
        pygame.draw.line(surf, GOLD, (ex + 22, ey + bounce + 19), (ex + 26, ey + bounce + 19), 2)
        pygame.draw.circle(surf, BLACK, (ex + 16, ey + bounce + 19), 2)
        pygame.draw.circle(surf, BLACK, (ex + 32, ey + bounce + 19), 2)

    # İsim yazısı
    color = enemy["data"]["color"]
    txt = font_sm.render(enemy["data"]["name"].split("\n")[0], True, color)
    surf.blit(txt, (ex + ew//2 - txt.get_width()//2, ey + bounce - 22))

    # Ali Hoca kafasında konuşma balonu taşıması
    if "ALI HOCA" in enemy["data"]["name"]:
        bubble_text = font_sm.render("ybs mi bilgisayar mühendisliği mi", True, BLACK)
        btw = bubble_text.get_width()
        bth = bubble_text.get_height()
        bbx = ex + ew // 2 - btw // 2
        bby = ey + bounce - bth - 32
        pygame.draw.rect(surf, WHITE, (bbx - 6, bby - 4, btw + 12, bth + 8), border_radius=6)
        pygame.draw.rect(surf, color, (bbx - 6, bby - 4, btw + 12, bth + 8), 2, border_radius=6)
        pygame.draw.polygon(surf, WHITE, [(ex + ew//2 - 6, bby + bth + 4), (ex + ew//2 + 6, bby + bth + 4), (ex + ew//2, bby + bth + 12)])
        pygame.draw.polygon(surf, color, [(ex + ew//2 - 6, bby + bth + 4), (ex + ew//2 + 6, bby + bth + 4), (ex + ew//2, bby + bth + 12)], 2)
        surf.blit(bubble_text, (bbx, bby))

    # HP bar
    pygame.draw.rect(surf, (60, 60, 60), (ex - 6, ey + bounce + eh + 6, ew + 12, 5))
    filled = int((enemy["hp"] / enemy["data"]["hp"]) * (ew + 12))
    pygame.draw.rect(surf, color, (ex - 6, ey + bounce + eh + 6, filled, 5))

# ──────────────────────────────────────────────────────────────────────────────
# Yazaki Kulesi Çizimi (Level 1 Sonu)
# ──────────────────────────────────────────────────────────────────────────────
def draw_yazaki_tower(surf, x, y):
    # Modern pencereli ofis kulesi
    pygame.draw.rect(surf, (200, 200, 210), (x, y - 180, 80, 180))
    pygame.draw.rect(surf, (150, 150, 160), (x, y - 180, 80, 180), 2)
    # Pencereler
    for wx in range(x + 10, x + 70, 20):
        for wy in range(y - 170, y - 10, 30):
            pygame.draw.rect(surf, (41, 128, 185), (wx, wy, 12, 20))
            pygame.draw.rect(surf, (100, 200, 255), (wx, wy, 12, 20), 1)
    # Yazaki Logolu Tabela
    pygame.draw.rect(surf, RED, (x - 10, y - 210, 100, 30), border_radius=4)
    pygame.draw.rect(surf, WHITE, (x - 10, y - 210, 100, 30), 2, border_radius=4)
    lbl = font_sm.render("YAZAKI", True, WHITE)
    surf.blit(lbl, (x + 50 - lbl.get_width()//2, y - 202))

# ──────────────────────────────────────────────────────────────────────────────
# Mısır Kulesi Çizimi (Cairo Tower - Level 2 Sonu)
# ──────────────────────────────────────────────────────────────────────────────
def draw_egypt_tower(surf, x, y):
    # Platform
    pygame.draw.rect(surf, (160, 140, 120), (x - 20, y - 20, 80, 20))
    pygame.draw.rect(surf, (120, 100, 80), (x - 20, y - 20, 80, 20), 2)
    
    # Kafes yapı gövdesi
    pygame.draw.rect(surf, (210, 180, 140), (x, y - 200, 40, 180))
    pygame.draw.rect(surf, (150, 120, 90), (x, y - 200, 40, 180), 2)
    for ly in range(y - 200, y - 20, 20):
        pygame.draw.line(surf, (150, 120, 90), (x, ly), (x + 40, ly + 20), 1)
        pygame.draw.line(surf, (150, 120, 90), (x + 40, ly), (x, ly + 20), 1)
        
    # Gözlem Terası (Daire şeklinde)
    pygame.draw.ellipse(surf, (244, 208, 63), (x - 15, y - 220, 70, 30))
    pygame.draw.ellipse(surf, (180, 140, 40), (x - 15, y - 220, 70, 30), 2)
    pygame.draw.rect(surf, (40, 40, 40), (x - 5, y - 212, 50, 10))
    
    # Tepe Anten ve kırmızı ışık
    pygame.draw.line(surf, (150, 120, 90), (x + 20, y - 220), (x + 20, y - 245), 2)
    pygame.draw.circle(surf, RED, (x + 20, y - 245), 4)
    
    # Tabela
    lbl = font_sm.render("MISIR KULESİ", True, WHITE)
    surf.blit(lbl, (x + 20 - lbl.get_width()//2, y - 15))

# ──────────────────────────────────────────────────────────────────────────────
# Nanoclouds Kalesi Çizimi
# ──────────────────────────────────────────────────────────────────────────────
def draw_castle(surf, x, y):
    # Base gray rectangle
    pygame.draw.rect(surf, (120, 120, 120), (x, y - 120, 180, 120))
    # Bricks lines
    for cy in range(y - 120, y, 20):
        pygame.draw.line(surf, (90, 90, 90), (x, cy), (x + 180, cy), 1)
    # battlements
    for cx in range(x, x + 180, 36):
        pygame.draw.rect(surf, (120, 120, 120), (cx, y - 135, 18, 15))
        pygame.draw.rect(surf, (90, 90, 90), (cx, y - 135, 18, 15), 1)
        
    # Left Tower
    pygame.draw.rect(surf, (100, 100, 100), (x - 25, y - 160, 35, 160))
    pygame.draw.polygon(surf, (200, 50, 50), [(x - 30, y - 160), (x - 7, y - 200), (x + 15, y - 160)])
    
    # Right Tower
    pygame.draw.rect(surf, (100, 100, 100), (x + 170, y - 160, 35, 160))
    pygame.draw.polygon(surf, (200, 50, 50), [(x + 165, y - 160), (x + 187, y - 200), (x + 210, y - 160)])
    
    # Main Arched Gate
    pygame.draw.rect(surf, (40, 30, 20), (x + 60, y - 70, 60, 70), border_top_left_radius=30, border_top_right_radius=30)
    pygame.draw.rect(surf, (80, 80, 80), (x + 60, y - 70, 60, 70), 3, border_top_left_radius=30, border_top_right_radius=30)
    
    # Banner: "NANOCLOUDS"
    pygame.draw.rect(surf, (41, 128, 185), (x + 20, y - 110, 140, 25), border_radius=4)
    pygame.draw.rect(surf, WHITE, (x + 20, y - 110, 140, 25), 1, border_radius=4)
    lbl = font_sm.render("NANOCLOUDS", True, WHITE)
    surf.blit(lbl, (x + 90 - lbl.get_width()//2, y - 97 - lbl.get_height()//2))

# ──────────────────────────────────────────────────────────────────────────────
# Prenses Gülşimal Çizimi
# ──────────────────────────────────────────────────────────────────────────────
def draw_princess(surf, x, y, frame):
    w, h = 36, 56
    tmp = pygame.Surface((w, h), pygame.SRCALPHA)
    
    # Dress
    pygame.draw.polygon(tmp, (41, 128, 185), [(18, 18), (6, 56), (30, 56)])
    # Belt
    pygame.draw.line(tmp, GOLD, (10, 36), (26, 36), 2)
    # Green Hijab
    pygame.draw.ellipse(tmp, (46, 117, 89), (6, 4, 24, 20))
    pygame.draw.rect(tmp, (46, 117, 89), (8, 18, 20, 8))
    # Face
    pygame.draw.ellipse(tmp, (255, 200, 160), (10, 6, 16, 14))
    # Eyes & Smile
    pygame.draw.circle(tmp, BLACK, (14, 12), 1.5)
    pygame.draw.circle(tmp, BLACK, (22, 12), 1.5)
    pygame.draw.arc(tmp, RED, (14, 12, 8, 5), math.pi, 2 * math.pi, 1)
    # Tiara
    pygame.draw.polygon(tmp, GOLD, [(12, 4), (14, 0), (18, 3), (22, 0), (24, 4)])
    
    # Birthday Cake
    pygame.draw.line(tmp, (200, 200, 200), (4, 38), (32, 38), 3)
    pygame.draw.rect(tmp, (240, 200, 220), (8, 28, 20, 10))
    pygame.draw.rect(tmp, (220, 110, 150), (8, 28, 20, 10), 1)
    # Sprinkles
    pygame.draw.circle(tmp, RED, (12, 33), 1)
    pygame.draw.circle(tmp, GOLD, (18, 33), 1)
    pygame.draw.circle(tmp, (50, 150, 250), (24, 33), 1)
    # Candle & Flame
    pygame.draw.line(tmp, WHITE, (18, 28), (18, 24), 2)
    flame_offset = int(math.sin(frame * 0.4) * 2)
    flame_color = (255, 120 + flame_offset * 30, 0)
    pygame.draw.circle(tmp, flame_color, (18, 22), 2)
    
    surf.blit(tmp, (x, y))

# ──────────────────────────────────────────────────────────────────────────────
# Parçacık (Efektler)
# ──────────────────────────────────────────────────────────────────────────────
class Particle:
    def __init__(self, x, y, color, count=10):
        self.particles = []
        for i in range(count):
            angle = random.uniform(0, 2 * math.pi)
            spd   = random.uniform(2, 6)
            self.particles.append({
                "x": x, "y": y,
                "vx": math.cos(angle) * spd,
                "vy": math.sin(angle) * spd,
                "life": 40, "color": color
            })

    def update(self):
        for p in self.particles:
            p["x"] += p["vx"]; p["y"] += p["vy"]; p["vy"] += 0.2; p["life"] -= 1
        self.particles = [p for p in self.particles if p["life"] > 0]

    def draw(self, surf):
        for p in self.particles:
            c = tuple(min(255, x) for x in p["color"])
            r = max(1, int(p["life"] / 10))
            pygame.draw.circle(surf, c, (int(p["x"]), int(p["y"])), r)

# ──────────────────────────────────────────────────────────────────────────────
# Blok, Mantar ve Para Sınıfları
# ──────────────────────────────────────────────────────────────────────────────
class MarioBlock:
    def __init__(self, x, y, type="brick"):
        self.rect = pygame.Rect(x, y, 40, 40)
        self.type = type # "brick", "question"
        self.has_item = type == "question"
        self.bump_y = 0
        self.bump_timer = 0

    def bump(self, spawn_mush_func, spawn_coin_func):
        if self.bump_timer == 0:
            self.bump_timer = 10
            if self.type == "question" and self.has_item:
                self.has_item = False
                # %50 ihtimalle mantar veya altın coin çıkar
                if random.random() < 0.4:
                    spawn_mush_func(self.rect.centerx, self.rect.y)
                else:
                    spawn_coin_func(self.rect.centerx, self.rect.y)

    def update(self):
        if self.bump_timer > 0:
            self.bump_y = -int(math.sin((self.bump_timer / 10.0) * math.pi) * 8)
            self.bump_timer -= 1
        else:
            self.bump_y = 0

    def draw(self, surf, camera_x):
        rx = self.rect.x - camera_x
        ry = self.rect.y + self.bump_y
        if self.type == "brick":
            pygame.draw.rect(surf, BLOCK_COL, (rx, ry, 40, 40), border_radius=4)
            pygame.draw.rect(surf, BRICK_BORDER, (rx, ry, 40, 40), 2, border_radius=4)
            # Tuğla desen çizgileri
            pygame.draw.line(surf, BRICK_BORDER, (rx, ry+20), (rx+40, ry+20), 1)
            pygame.draw.line(surf, BRICK_BORDER, (rx+15, ry), (rx+15, ry+20), 1)
            pygame.draw.line(surf, BRICK_BORDER, (rx+30, ry+20), (rx+30, ry+40), 1)
        elif self.type == "question":
            col = QUESTION_COL if self.has_item else (100, 100, 100)
            bord = QUESTION_BORDER if self.has_item else (70, 70, 70)
            pygame.draw.rect(surf, col, (rx, ry, 40, 40), border_radius=6)
            pygame.draw.rect(surf, bord, (rx, ry, 40, 40), 3, border_radius=6)
            txt = font_md.render("?" if self.has_item else "•", True, WHITE)
            surf.blit(txt, (rx + 20 - txt.get_width()//2, ry + 20 - txt.get_height()//2))

class SuperMushroom:
    def __init__(self, x, y):
        self.rect = pygame.Rect(x - 16, y - 32, 32, 32)
        self.vx = 2
        self.vy = 0
        self.active = True

    def update(self, blocks):
        self.vy += GRAVITY
        self.rect.x += self.vx
        
        # Yatay blok çarpışması
        for b in blocks:
            if self.rect.colliderect(b.rect):
                if self.vx > 0:
                    self.rect.right = b.rect.left
                else:
                    self.rect.left = b.rect.right
                self.vx = -self.vx

        self.rect.y += self.vy
        
        # Dikey blok çarpışması
        for b in blocks:
            if self.rect.colliderect(b.rect):
                if self.vy > 0:
                    self.rect.bottom = b.rect.top
                    self.vy = 0

        # Zemin limiti
        if self.rect.bottom >= GROUND_Y:
            self.rect.bottom = GROUND_Y
            self.vy = 0

    def draw(self, surf, camera_x):
        rx = self.rect.x - camera_x
        ry = self.rect.y
        # Mantar şapkası (Mushroom Cap - Kırmızı/Beyaz lekeli)
        pygame.draw.ellipse(surf, RED, (rx, ry, 32, 20))
        pygame.draw.circle(surf, WHITE, (rx + 8, ry + 6), 3)
        pygame.draw.circle(surf, WHITE, (rx + 24, ry + 6), 3)
        pygame.draw.circle(surf, WHITE, (rx + 16, ry + 12), 4)
        # Mantar gövdesi (Stem)
        pygame.draw.rect(surf, (255, 220, 180), (rx + 8, ry + 18, 16, 14), border_radius=2)
        pygame.draw.circle(surf, BLACK, (rx + 12, ry + 24), 2)
        pygame.draw.circle(surf, BLACK, (rx + 20, ry + 24), 2)

class FloatingCoin:
    def __init__(self, x, y):
        self.x = x
        self.y = y
        self.vy = -6
        self.timer = 30

    def update(self):
        self.y += self.vy
        self.vy += 0.3
        self.timer -= 1

    def draw(self, surf, camera_x):
        rx = int(self.x - camera_x)
        ry = int(self.y)
        pygame.draw.ellipse(surf, GOLD, (rx - 10, ry - 12, 20, 24))
        pygame.draw.ellipse(surf, (243, 156, 18), (rx - 6, ry - 8, 12, 16))

# ── Ana Oyun Akışı ────────────────────────────────────────────────────────────
def main():
    def load_level(state, level_num):
        state["level"] = level_num
        
        # Oyuncu başlangıç konumu
        state["player"]["x"] = 100.0
        state["player"]["y"] = float(GROUND_Y - 54)
        state["player"]["vy"] = 0.0
        state["player"]["on_ground"] = True
        state["player"]["invincible"] = 0
        state["player"]["is_big"] = False
        
        # Ekran, mermi ve efekt temizliği
        state["camera_x"] = 0
        state["projectiles"] = []
        state["p_projectiles"] = []
        state["particles"] = []
        state["mushrooms"] = []
        state["floating_coins"] = []
        state["clouds"] = [(random.randint(0, W), random.randint(30, 100), random.randint(80, 140)) for _ in range(8)]
        
        # Zemin blokları
        state["blocks"] = []
        for bx in range(0, LEVEL_WIDTH, 40):
            if (600 <= bx < 720) or (1600 <= bx < 1760) or (2600 <= bx < 2760):
                continue
            state["blocks"].append(MarioBlock(bx, GROUND_Y))
            
        # Havada asılı bloklar
        floating_designs = [
            (250, GROUND_Y - 140, "brick"), (290, GROUND_Y - 140, "question"), (330, GROUND_Y - 140, "brick"),
            (500, GROUND_Y - 160, "question"), (540, GROUND_Y - 160, "question"),
            (580, GROUND_Y - 100, "brick"), (640, GROUND_Y - 100, "brick"), (720, GROUND_Y - 100, "brick"),
            (900, GROUND_Y - 140, "brick"), (940, GROUND_Y - 220, "question"), (980, GROUND_Y - 140, "brick"),
            (1550, GROUND_Y - 90, "brick"), (1640, GROUND_Y - 150, "brick"), (1730, GROUND_Y - 150, "brick"), (1820, GROUND_Y - 90, "brick"),
            (2100, GROUND_Y - 160, "question"), (2140, GROUND_Y - 160, "brick"), (2180, GROUND_Y - 160, "question"),
            (2550, GROUND_Y - 100, "brick"), (2640, GROUND_Y - 180, "question"), (2730, GROUND_Y - 100, "brick"),
            (3000, GROUND_Y - 150, "brick"), (3040, GROUND_Y - 150, "question"), (3080, GROUND_Y - 150, "brick")
        ]
        for x, y, t in floating_designs:
            state["blocks"].append(MarioBlock(x, y, t))
            
        # Bölüm canavarları
        state["enemies"] = []
        if level_num == 1:
            # CINPOP
            state["enemies"].append({
                "data": ENEMIES[0], "x": 800.0, "y": float(GROUND_Y - 48),
                "vy": 0.0, "on_ground": True, "hp": ENEMIES[0]["hp"], "timer": 0, "dead": False
            })
            state["enemies"].append({
                "data": ENEMIES[0], "x": 1800.0, "y": float(GROUND_Y - 48),
                "vy": 0.0, "on_ground": True, "hp": ENEMIES[0]["hp"], "timer": 0, "dead": False
            })
        elif level_num == 2:
            # ALİ HOCA
            state["enemies"].append({
                "data": ENEMIES[2], "x": 800.0, "y": float(GROUND_Y - 48),
                "vy": 0.0, "on_ground": True, "hp": ENEMIES[2]["hp"], "timer": 0, "dead": False
            })
            state["enemies"].append({
                "data": ENEMIES[2], "x": 1800.0, "y": float(GROUND_Y - 48),
                "vy": 0.0, "on_ground": True, "hp": ENEMIES[2]["hp"], "timer": 0, "dead": False
            })
        elif level_num == 3:
            # GÜLŞİMALADES
            state["enemies"].append({
                "data": ENEMIES[1], "x": 800.0, "y": float(GROUND_Y - 48),
                "vy": 0.0, "on_ground": True, "hp": ENEMIES[1]["hp"], "timer": 0, "dead": False
            })
            state["enemies"].append({
                "data": ENEMIES[1], "x": 1800.0, "y": float(GROUND_Y - 48),
                "vy": 0.0, "on_ground": True, "hp": ENEMIES[1]["hp"], "timer": 0, "dead": False
            })

    def init_state():
        state = {
            "player": {
                "x": 100.0, "y": float(GROUND_Y - 54),
                "vy": 0.0, "on_ground": True,
                "dir": 1, "invincible": 0,
                "is_big": False
            },
            "enemies": [],
            "blocks": [],
            "mushrooms": [],
            "floating_coins": [],
            "projectiles": [],
            "p_projectiles": [],
            "particles": [],
            "clouds": [],
            "score": 0,
            "lives": 5,
            "level": 1,
            "camera_x": 0,
            "frame": 0,
            "shoot_cd": 0,
            "state": "play", # play / dead / win
        }
        load_level(state, 1)
        return state


    state = init_state()

    def spawn_enemy(idx):
        d = ENEMIES[idx]
        state["enemy"] = {
            "data": d,
            "x": float(state["player"]["x"] + 650), "y": float(GROUND_Y - 48),
            "vy": 0.0, "on_ground": True,
            "hp": d["hp"],
            "timer": 0,
        }

    def spawn_mushroom(x, y):
        state["mushrooms"].append(SuperMushroom(x, y))
        sound_grow.play()

    def spawn_coin(x, y):
        state["floating_coins"].append(FloatingCoin(x, y))
        state["score"] += 100
        sound_coin.play()

    def draw_background():
        # Gradient background
        for row in range(GROUND_Y):
            t = row / GROUND_Y
            r = int(BG_TOP[0] * (1-t) + BG_BOT[0] * t)
            g = int(BG_TOP[1] * (1-t) + BG_BOT[1] * t)
            b = int(BG_TOP[2] * (1-t) + BG_BOT[2] * t)
            pygame.draw.line(screen, (r, g, b), (0, row), (W, row))

        # Zemin
        pygame.draw.rect(screen, GROUND_COL, (0, GROUND_Y, W, H - GROUND_Y))
        pygame.draw.rect(screen, GRASS_COL, (0, GROUND_Y, W, 8))

        # Yıldızlar
        for sx, sy in [(50,80),(130,30),(210,60),(310,20),(460,90),(570,40),(710,70),(830,50),(950,30)]:
            star_x = int((sx - state["camera_x"] * 0.15) % W)
            pygame.draw.circle(screen, (220, 220, 255), (star_x, sy), 2)

        # Bulutlar
        for i, (cx, cy, cw) in enumerate(state["clouds"]):
            new_x = int((cx - state["camera_x"] * 0.35) % (W + cw))
            s = pygame.Surface((cw, 40), pygame.SRCALPHA)
            pygame.draw.ellipse(s, (255,255,255,30), (0, 10, cw, 25))
            pygame.draw.ellipse(s, (255,255,255,20), (cw//4, 0, cw//2, 28))
            screen.blit(s, (new_x - cw, cy))

    running = True
    while running:
        dt = clock.tick(FPS)
        
        # ── Olaylar ──────────────────────────────────────────────────────────
        keys = pygame.key.get_pressed()
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                running = False
            if event.type == pygame.KEYDOWN:
                if event.key == pygame.K_r and state["state"] != "play":
                    state = init_state()

        # ── Güncelle ─────────────────────────────────────────────────────────
        if state["state"] == "play":
            state["frame"] += 1
            pl = state["player"]
            p_height = 68 if pl["is_big"] else 54
            p_width = 40 if pl["is_big"] else 32

            # Zıplama girdisi
            if (keys[pygame.K_UP] or keys[pygame.K_SPACE] or keys[pygame.K_w]) and pl["on_ground"]:
                pl["vy"] = JUMP_V
                pl["on_ground"] = False
                sound_jump.play()

            # Oyuncu hareketi (Yatay)
            dx = 0
            if keys[pygame.K_LEFT]  or keys[pygame.K_a]:
                dx = -5.0; pl["dir"] = -1
            if keys[pygame.K_RIGHT] or keys[pygame.K_d]:
                dx = 5.0; pl["dir"] =  1
            pl["x"] += dx
            pl["x"] = max(0, min(LEVEL_WIDTH - p_width, pl["x"]))

            # Yatay blok çarpışması
            player_rect = pygame.Rect(pl["x"], pl["y"], p_width, p_height)
            for b in state["blocks"]:
                if player_rect.colliderect(b.rect):
                    if dx > 0:
                        pl["x"] = b.rect.left - p_width
                    elif dx < 0:
                        pl["x"] = b.rect.right
                    player_rect.x = pl["x"]

            # Kamera güncelleme
            state["camera_x"] = int(pl["x"] - W // 3)
            state["camera_x"] = max(0, min(LEVEL_WIDTH - W, state["camera_x"]))

            # Yerçekimi ve Zıplama (Dikey)
            pl["vy"] += GRAVITY
            pl["y"]  += pl["vy"]
            pl["on_ground"] = False

            # Çukura düşme ölümü
            if pl["y"] > H + 50:
                state["lives"] -= 1
                sound_hurt.play()
                if state["lives"] <= 0:
                    state["state"] = "dead"
                else:
                    # Respawn
                    pl["x"] = max(100.0, pl["x"] - 200)
                    pl["y"] = float(GROUND_Y - p_height)
                    pl["vy"] = 0
                    pl["on_ground"] = True
                    pl["invincible"] = 90
                    pl["is_big"] = False

            # Dikey blok çarpışması
            player_rect = pygame.Rect(pl["x"], pl["y"], p_width, p_height)
            for b in state["blocks"]:
                if player_rect.colliderect(b.rect):
                    if pl["vy"] > 0:  # Aşağı düşerken ayak basma
                        pl["y"] = b.rect.top - p_height
                        pl["vy"] = 0
                        pl["on_ground"] = True
                    elif pl["vy"] < 0:  # Yukarı zıplarken kafayla vurma
                        pl["y"] = b.rect.bottom
                        pl["vy"] = 0
                        b.bump(spawn_mushroom, spawn_coin)
                    player_rect.y = pl["y"]

            # Ateş Etme Girdisi (Z/X/Aşağı Ok/S tuşları ile mermi fırlatma)
            if state["shoot_cd"] > 0:
                state["shoot_cd"] -= 1
            if (keys[pygame.K_z] or keys[pygame.K_x] or keys[pygame.K_DOWN] or keys[pygame.K_s]) and state["shoot_cd"] == 0:
                state["shoot_cd"] = 15  # Atış cooldown
                proj = {
                    "x": pl["x"] + (p_width if pl["dir"] > 0 else 0),
                    "y": pl["y"] + p_height // 2,
                    "vx": pl["dir"] * 8.0,
                    "life": 60
                }
                state["p_projectiles"].append(proj)
                sound_shoot.play()

            # Oyuncu geçici yenilmezlik süresini azalt
            if pl["invincible"] > 0:
                pl["invincible"] -= 1

            # Blokları güncelle (bump animasyonu vb. için)
            for b in state["blocks"]:
                b.update()

            # Mantarları güncelle ve çarpışmayı kontrol et
            for m in state["mushrooms"]:
                if m.active:
                    m.update(state["blocks"])
                    player_rect = pygame.Rect(pl["x"], pl["y"], p_width, p_height)
                    if player_rect.colliderect(m.rect):
                        m.active = False
                        if not pl["is_big"]:
                            pl["is_big"] = True
                            pl["y"] -= 14
                        state["score"] += 500
                        sound_grow.play()
            # Pasif mantarları temizle
            state["mushrooms"] = [m for m in state["mushrooms"] if m.active]

            # Altın coinleri güncelle
            for fc in state["floating_coins"]:
                fc.update()
            state["floating_coins"] = [fc for fc in state["floating_coins"] if fc.timer > 0]
            for en in state["enemies"]:
                if en["dead"]:
                    continue

                en["timer"] += 1
                spd = en["data"]["speed"]

                # Sadece oyuncu yakınsa hareket etsin
                if abs(en["x"] - pl["x"]) < 600:
                    if en["x"] > pl["x"] + 150: en["x"] -= spd
                    elif en["x"] < pl["x"] - 150: en["x"] += spd
                
                en["vy"] += GRAVITY
                en["y"]  += en["vy"]
                
                # Düşman blok çarpışması
                en["on_ground"] = False
                for b in state["blocks"]:
                    en_rect = pygame.Rect(en["x"], en["y"], 48, 48)
                    if en_rect.colliderect(b.rect):
                        if en["vy"] > 0 and en_rect.bottom - en["vy"] <= b.rect.top + 6:
                            en["y"] = b.rect.top - 48
                            en["vy"] = 0
                            en["on_ground"] = True

                # Zıplama
                fire_rate = en["data"]["fire"]
                if en["timer"] % 90 == 0 and en["on_ground"]:
                    en["vy"] = JUMP_V * 0.8

                # Ateş Etme
                if en["timer"] % fire_rate == 0 and abs(en["x"] - pl["x"]) < 500:
                    dx = pl["x"] - en["x"]; dy = pl["y"] - en["y"]
                    dist = math.sqrt(dx*dx + dy*dy) or 1
                    # Canavarın sırasına göre mermi hızı
                    spd2 = 5 + ENEMIES.index(en["data"])
                    is_ali_hoca = "ALI HOCA" in en["data"]["name"]

                    proj = {
                        "x": en["x"] + 24, "y": en["y"] + 24,
                        "vx": dx/dist*spd2, "vy": dy/dist*spd2,
                        "color": en["data"]["pc"], "life": 100,
                    }
                    if is_ali_hoca:
                        proj["type"] = "cap"
                    state["projectiles"].append(proj)

                    # Çift mermi
                    if is_ali_hoca and en["timer"] % (fire_rate * 2) == 0:
                        proj2 = {
                            "x": en["x"] + 24, "y": en["y"] + 24,
                            "vx": dx/dist*spd2*0.7, "vy": dy/dist*spd2*0.7 - 3,
                            "color": en["data"]["pc"], "life": 100,
                            "type": "cap"
                        }
                        state["projectiles"].append(proj2)

            # Mermileri güncelle
            for p in state["projectiles"]:
                p["x"] += p["vx"]; p["y"] += p["vy"]; p["vy"] += 0.1; p["life"] -= 1
            state["projectiles"] = [p for p in state["projectiles"] if p["life"] > 0]

            for p in state["p_projectiles"]:
                p["x"] += p["vx"]; p["life"] -= 1
            state["p_projectiles"] = [p for p in state["p_projectiles"] if p["life"] > 0 and 0 < p["x"] < LEVEL_WIDTH]

            # Çarpışma: oyuncu mermileri canavarlara
            for pp in state["p_projectiles"][:]:
                for en in state["enemies"]:
                    if en["dead"]:
                        continue
                    ex, ey = int(en["x"]), int(en["y"])
                    if ex < pp["x"] < ex+48 and ey < pp["y"] < ey+48:
                        if pp in state["p_projectiles"]:
                            state["p_projectiles"].remove(pp)
                        en["hp"] -= 1
                        state["score"] += 15
                        sound_stomp.play()
                        state["particles"].append(Particle(pp["x"], pp["y"], en["data"]["color"]))
                        if en["hp"] <= 0:
                            en["dead"] = True
                            state["particles"].append(Particle(ex+24, ey+24, en["data"]["color"], 20))
                            state["score"] += 200
                        break

            # Çarpışma: düşman mermileri/bedenleri oyuncuya
            if pl["invincible"] == 0:
                px, py = int(pl["x"]), int(pl["y"])
                
                # Mermi çarpışması
                for pr in state["projectiles"][:]:
                    if pr.get("type") == "cap":
                        hit_width = 16
                        hit_height = 14
                    elif "text" in pr:
                        txt_temp = font_sm.render(pr["text"], True, RED)
                        hit_width = txt_temp.get_width()
                        hit_height = txt_temp.get_height()
                    else:
                        hit_width = 14
                        hit_height = 14
                    if (px < pr["x"] + hit_width and px + p_width > pr["x"] and 
                        py < pr["y"] + hit_height and py + p_height > pr["y"]):
                        if pr in state["projectiles"]:
                            state["projectiles"].remove(pr)
                        sound_hurt.play()
                        state["particles"].append(Particle(px + p_width//2, py + p_height//2, RED))
                        if pl["is_big"]:
                            pl["is_big"] = False
                            pl["invincible"] = 90
                        else:
                            state["lives"] -= 1
                            pl["invincible"] = 90
                            if state["lives"] <= 0:
                                state["state"] = "dead"
                        break
                        
                # Canavarlara zıplayarak vurma (Stomp) ve Çarpışma kontrolü
                for en in state["enemies"]:
                    if en["dead"]:
                        continue
                    ex, ey = int(en["x"]), int(en["y"])
                    if abs((pl["x"]+p_width//2) - (ex+24)) < 36 and abs((pl["y"]+p_height//2) - (ey+24)) < 36:
                        # Düşüyor ve düşmanın üzerinden iniyorsa (stomp)
                        if pl["vy"] > 0 and pl["y"] + p_height - pl["vy"] <= ey + 18:
                            pl["vy"] = JUMP_V * 0.7  # Yukarı sıçra
                            en["hp"] -= 1
                            state["score"] += 100
                            sound_stomp.play()
                            state["particles"].append(Particle(ex+24, ey+24, en["data"]["color"], 15))
                            if en["hp"] <= 0:
                                en["dead"] = True
                                state["particles"].append(Particle(ex+24, ey+24, en["data"]["color"], 25))
                                state["score"] += 500
                        else:
                            # Oyuncu hasar alır
                            if pl["invincible"] == 0:
                                sound_hurt.play()
                                state["particles"].append(Particle(pl["x"]+p_width//2, pl["y"]+p_height//2, RED))
                                if pl["is_big"]:
                                    pl["is_big"] = False
                                    pl["invincible"] = 90
                                    pl["y"] += 14
                                else:
                                    state["lives"] -= 1
                                    pl["invincible"] = 90
                                    if state["lives"] <= 0:
                                        state["state"] = "dead"
                        break

            # Bitiş ve Bölüm Geçiş Kontrolü
            if pl["x"] >= 3320:
                if state["level"] == 1:
                    sound_coin.play()
                    load_level(state, 2)
                elif state["level"] == 2:
                    sound_coin.play()
                    load_level(state, 3)
                elif state["level"] == 3:
                    state["state"] = "win"
                    sound_coin.play()

            # Parçacıklar
            for part in state["particles"]:
                part.update()
            state["particles"] = [p for p in state["particles"] if p.particles]

    # ── Çiz ──────────────────────────────────────────────────────────────
        # Gradient Arka Plan ve Yıldızlar
        draw_background()

        # Parçacıklar
        for part in state["particles"]:
            part.draw(screen)

        # Blokları Çiz
        for b in state["blocks"]:
            b.draw(screen, state["camera_x"])

        # Mantarları Çiz
        for m in state["mushrooms"]:
            if m.active:
                m.draw(screen, state["camera_x"])

        # Altın Coinleri Çiz
        for c in state["floating_coins"]:
            c.draw(screen, state["camera_x"])

        # Düşman Mermilerini Çiz (Konuşma Balonları veya Mezuniyet Kepler)
        for p in state["projectiles"]:
            rx = int(p["x"] - state["camera_x"])
            ry = int(p["y"])
            if p.get("type") == "cap":
                # Diamond cap top (Elmas şeklinde kep üstü)
                pygame.draw.polygon(screen, BLACK, [(rx - 10, ry), (rx, ry - 6), (rx + 10, ry), (rx, ry + 6)])
                pygame.draw.polygon(screen, GOLD, [(rx - 10, ry), (rx, ry - 6), (rx + 10, ry), (rx, ry + 6)], 1)
                # Cap base (Kep tabanı)
                pygame.draw.rect(screen, BLACK, (rx - 5, ry, 10, 5))
                # Tassel (Püskül)
                pygame.draw.line(screen, GOLD, (rx, ry), (rx + 8, ry + 8), 2)
            elif "text" in p:
                txt = font_sm.render(p["text"], True, RED)
                text_w = txt.get_width()
                text_h = txt.get_height()
                pygame.draw.rect(screen, WHITE, (rx - 5, ry - 5, text_w + 10, text_h + 10), border_radius=6)
                pygame.draw.rect(screen, p["color"], (rx - 5, ry - 5, text_w + 10, text_h + 10), 2, border_radius=6)
                screen.blit(txt, (rx, ry))
            else:
                pygame.draw.circle(screen, p["color"], (rx, ry), 7)
                s = pygame.Surface((20, 20), pygame.SRCALPHA)
                pygame.draw.circle(s, (*p["color"], 60), (10, 10), 10)
                screen.blit(s, (rx-10, ry-10))

        # Oyuncu Mermilerini Çiz
        for p in state["p_projectiles"]:
            pygame.draw.circle(screen, GOLD, (int(p["x"] - state["camera_x"]), int(p["y"])), 6)

        # Bölüm sonu yapılarını çiz
        if state["level"] == 1:
            draw_yazaki_tower(screen, 3200 - state["camera_x"], GROUND_Y)
        elif state["level"] == 2:
            draw_egypt_tower(screen, 3200 - state["camera_x"], GROUND_Y)
        elif state["level"] == 3:
            draw_castle(screen, 3200 - state["camera_x"], GROUND_Y)
            draw_princess(screen, 3320 - state["camera_x"], GROUND_Y - 56, state["frame"])

        # Baş Kahraman: Gülşimal (Mario Tulumlu ve Başörtülü)
        draw_mario(screen, int(state["player"]["x"] - state["camera_x"]), int(state["player"]["y"]),
                   state["player"]["dir"], state["player"]["invincible"], state["frame"], state["player"]["is_big"])

        # Düşmanlar / Canavarlar
        if state["state"] == "play" or state["state"] == "win":
            for en in state["enemies"]:
                if not en["dead"]:
                    draw_enemy(screen, en, state["frame"], state["camera_x"])

        # HUD
        defeated_count = len([e for e in state["enemies"] if e["dead"]])
        total_bosses = len(state["enemies"])
        lives_txt = font_md.render("❤ " * state["lives"] + f"  SKOR: {state['score']}  BÖLÜM: {state['level']}/3  BOSS: {defeated_count}/{total_bosses}", True, WHITE)
        screen.blit(lives_txt, (10, 10))

        ctrl = font_sm.render("← → Hareket  ↑/SPACE Zıpla  Z/X/Aşağı Ok: Ateş Et  |  R: Tekrar", True, (150,150,200))
        screen.blit(ctrl, (W//2 - ctrl.get_width()//2, H - 22))

        # Canavar Açıklaması (Oyuncuya en yakın ve canlı olan boss)
        if state["state"] == "play":
            alive_enemies = [e for e in state["enemies"] if not e["dead"]]
            if alive_enemies:
                closest_enemy = min(alive_enemies, key=lambda e: abs(e["x"] - pl["x"]))
                if abs(closest_enemy["x"] - pl["x"]) < 600:
                    d = closest_enemy["data"]
                    desc = font_sm.render(f">>> BOSS {d['name'].split(chr(10))[0]}: {d['desc']} <<<", True, d["color"])
                    screen.blit(desc, (W//2 - desc.get_width()//2, 35))

        # Oyun Sonu Ekranları
        if state["state"] == "dead":
            overlay = pygame.Surface((W, H), pygame.SRCALPHA)
            overlay.fill((0, 0, 0, 180))
            screen.blit(overlay, (0, 0))
            t1 = font_xl.render("GAME OVER 😢", True, RED)
            t2 = font_lg.render(f"Skor: {state['score']}  |  R = Tekrar Oyna", True, WHITE)
            screen.blit(t1, (W//2 - t1.get_width()//2, H//2 - 50))
            screen.blit(t2, (W//2 - t2.get_width()//2, H//2 + 20))

        if state["state"] == "win":
            overlay = pygame.Surface((W, H), pygame.SRCALPHA)
            overlay.fill((0, 0, 0, 190))
            screen.blit(overlay, (0, 0))
            msgs = [
                ("TEBRİKLER! 🎉", GOLD),
                ("Tüm canavarları yendin ve engelleri aştın!", WHITE),
                ("NANOCLOUDS OFİSİNE ULAŞTIN!", (0, 255, 180)),
                ("Gülşimal seni bekliyor...", (200, 200, 255)),
                ("DOĞUM GÜNÜN KUTLU OLSUN! 🎂🍰", GOLD),
                (f"Skorun: {state['score']}  |  R = Tekrar Oyna", (180,180,180)),
            ]
            start_y = H//2 - len(msgs)*22
            for i, (msg, col) in enumerate(msgs):
                f = font_xl if i == 0 else (font_lg if i in (2,4) else font_md)
                t = f.render(msg, True, col)
                screen.blit(t, (W//2 - t.get_width()//2, start_y + i*48))

        pygame.display.flip()

    pygame.quit()
    sys.exit()

if __name__ == "__main__":
    main()
