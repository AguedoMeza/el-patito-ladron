import pygame
import math
import time
import random
import json
import sys
import os

# ---------------- CONFIG ----------------
ANCHO, ALTO = 900, 600
FPS = 60
ARCHIVO_RECORDS = "records.json"

COLOR_TEXTO = (255, 80, 80)
COLOR_TIMER = (230, 230, 230)
COLOR_ORO = (255, 215, 0)

# ---------------- INIT ----------------
pygame.init()
pygame.mixer.init()

pantalla = pygame.display.set_mode((ANCHO, ALTO))
pygame.display.set_caption("El Patito Ladrón 🦆")
clock = pygame.time.Clock()

fuente = pygame.font.SysFont("Consolas", 24, bold=True)
fuente_grande = pygame.font.SysFont("Consolas", 36, bold=True)

# ---------------- AUDIO ----------------
audio_perder = pygame.mixer.Sound("YA NO VENGAN.mp3")
audio_perder.set_volume(0.8)

# ---------------- FONDO ----------------
fondo = pygame.image.load("cerrosilla.jpg").convert()
fondo = pygame.transform.scale(fondo, (ANCHO, ALTO))

# ---------------- IMÁGENES ----------------
patito_img = pygame.image.load("patito.png").convert_alpha()
patito_img = pygame.transform.smoothscale(patito_img, (70, 70))

cursor_img = pygame.image.load("chiriwillo.png").convert_alpha()
cursor_img = pygame.transform.smoothscale(cursor_img, (40, 40))

# ---------------- RECORDS ----------------
def cargar_records():
    if not os.path.exists(ARCHIVO_RECORDS):
        return []
    with open(ARCHIVO_RECORDS, "r") as f:
        return json.load(f)

def guardar_records(records):
    with open(ARCHIVO_RECORDS, "w") as f:
        json.dump(records, f, indent=4)

def evaluar_record(tiempo, records):
    temp = records.copy()
    temp.append({"name": "___", "time": tiempo})
    temp.sort(key=lambda x: x["time"], reverse=True)
    for i in range(min(3, len(temp))):
        if temp[i]["time"] == tiempo:
            return i
    return None

# ---------------- PATITO ----------------
class Patito:
    def __init__(self):
        self.reiniciar()

    def reiniciar(self):
        self.x = random.randint(100, ANCHO - 100)
        self.y = random.randint(100, ALTO - 100)
        self.inicio = time.time()

    def actualizar(self, mx, my):
        velocidad = 1 + (time.time() - self.inicio) * 0.35
        dx, dy = mx - self.x, my - self.y
        dist = math.hypot(dx, dy)
        if dist:
            self.x += (dx / dist) * velocidad
            self.y += (dy / dist) * velocidad

    def colision(self, mx, my):
        return math.hypot(mx - self.x, my - self.y) < 35

    def dibujar(self):
        rect = patito_img.get_rect(center=(self.x, self.y))
        pantalla.blit(patito_img, rect)

# ---------------- UI ----------------
def formato_tiempo(t):
    return f"{t:.4f}"

def mostrar_timer(inicio):
    t = time.time() - inicio
    txt = fuente.render(formato_tiempo(t), True, COLOR_TIMER)
    pantalla.blit(txt, (10, 10))
    return t

def mostrar_top(records):
    if not records:
        return
    top = records[0]
    texto = f"TOP: {top['name']} {formato_tiempo(top['time'])}"
    render = fuente.render(texto, True, COLOR_ORO)
    pantalla.blit(render, render.get_rect(topright=(ANCHO - 10, 10)))

def dibujar_cursor():
    mx, my = pygame.mouse.get_pos()
    rect = cursor_img.get_rect(center=(mx, my))
    pantalla.blit(cursor_img, rect)

# ---------------- INPUT RECORD ----------------
def pedir_iniciales(records, tiempo, posicion):
    nombre = ""

    temp = records.copy()
    temp.append({"name": "___", "time": tiempo})
    temp.sort(key=lambda x: x["time"], reverse=True)
    temp = temp[:3]

    while True:
        pantalla.blit(fondo, (0, 0))

        titulo = fuente_grande.render("NUEVO RECORD", True, COLOR_TEXTO)
        pantalla.blit(titulo, titulo.get_rect(center=(ANCHO // 2, 80)))

        y = 150
        for i, r in enumerate(temp):
            flecha = "➤ " if i == posicion else "  "
            color = COLOR_ORO if i == posicion else COLOR_TIMER
            txt = fuente.render(
                f"{flecha}{r['name']}  {formato_tiempo(r['time'])}",
                True, color
            )
            pantalla.blit(txt, (ANCHO // 2 - 120, y + i * 40))

        sub = fuente.render("Ingresa 3 iniciales:", True, COLOR_TIMER)
        nom = fuente_grande.render(nombre, True, (255, 255, 255))

        pantalla.blit(sub, sub.get_rect(center=(ANCHO // 2, 300)))
        pantalla.blit(nom, nom.get_rect(center=(ANCHO // 2, 350)))

        pygame.display.flip()

        for e in pygame.event.get():
            if e.type == pygame.QUIT:
                pygame.quit()
                sys.exit()
            if e.type == pygame.KEYDOWN:
                if e.key == pygame.K_RETURN and len(nombre) == 3:
                    return nombre
                elif e.key == pygame.K_BACKSPACE:
                    nombre = nombre[:-1]
                elif len(nombre) < 3 and e.unicode.isalpha():
                    nombre += e.unicode.upper()

# ---------------- MAIN ----------------
def main():
    pygame.mouse.set_visible(False)

    patito = Patito()
    records = cargar_records()
    inicio = time.time()
    perdido = False

    while True:
        clock.tick(FPS)
        pantalla.blit(fondo, (0, 0))

        for e in pygame.event.get():
            if e.type == pygame.QUIT:
                pygame.mouse.set_visible(True)
                pygame.quit()
                sys.exit()
            if e.type == pygame.KEYDOWN and e.key == pygame.K_ESCAPE:
                pygame.mouse.set_visible(True)
                pygame.quit()
                sys.exit()

        mx, my = pygame.mouse.get_pos()

        if not perdido:
            tiempo = mostrar_timer(inicio)
            mostrar_top(records)

            patito.actualizar(mx, my)
            patito.dibujar()

            if patito.colision(mx, my):
                perdido = True
                audio_perder.play()

                pos = evaluar_record(tiempo, records)
                if pos is not None:
                    nombre = pedir_iniciales(records, tiempo, pos)
                    records.append({"name": nombre, "time": tiempo})
                    records.sort(key=lambda x: x["time"], reverse=True)
                    records = records[:3]
                    guardar_records(records)

                pygame.time.delay(2000)
                patito.reiniciar()
                inicio = time.time()
                perdido = False

        dibujar_cursor()
        pygame.display.flip()

# ---------------- RUN ----------------
if __name__ == "__main__":
    main()