# Newenken · Guía de colores y tipografías

Frutos secos · Entregas en Neuquén · @newenken.nqn

Esta guía sirve para que el flyer, las historias, la web y el packaging se vean como una misma marca. Hay una **base fija** que se usa siempre, una **paleta pastel** que sale de los productos y una **paleta de temporada** para fechas especiales como Navidad.

---

## 1. Base fija (siempre presente)

Son los colores que identifican a Newenken en cualquier pieza.

| Rol | Nombre | HEX | Uso |
|---|---|---|---|
| Fondo principal | Crema | `#F7F1E6` | Fondo de web, flyers e historias |
| Fondo alternativo | Kraft claro | `#EFE4D2` | Secciones, tarjetas, bloques |
| Texto y marca | Verde pino | `#1F3A2E` | Logo, títulos, textos, franjas de contacto |
| Texto secundario | Tostado | `#4A3426` | Textos largos, descripciones |
| Acento | Terracota | `#9A4632` | Precios, botones, detalles destacados |
| Detalle | Mostaza suave | `#C9A35A` | Líneas finas, íconos, separadores (no para texto) |

---

## 2. Paleta pastel de productos

Cada color sale de un producto. Sirven para fondos de tarjetas, etiquetas por producto, categorías en la web o historias temáticas. **Van siempre con texto verde pino o tostado encima**, nunca con texto blanco.

| Producto | Nombre | HEX |
|---|---|---|
| Almendras | Almendra rosada | `#F1D9CB` |
| Maní, garrapiñada | Maní manteca | `#F3E4BF` |
| Maíz frito | Damasco | `#F6D3B8` |
| Nueces, mixes | Pistacho | `#D6E2C4` |
| Pasas | Pasa lavanda | `#DCD2E4` |

**Consejo:** usá uno o dos pasteles por pieza, no todos juntos. La base crema + verde pino es lo que mantiene todo unido.

---

## 3. Paleta de temporada: Navidad

Se suma a la base solo en diciembre (como el flyer de la promo navideña).

| Nombre | HEX | Uso |
|---|---|---|
| Rojo navidad apagado | `#A23B2A` | Esferas, moño, etiqueta de precio |
| Dorado | `#C9A35A` | Esferas, hilos, tapitas |
| Verde pino | `#1F3A2E` | Esferas, ramas |

Para otras fechas (Pascua, Día de la Madre, etc.) se puede armar una paleta de temporada igual: la base se mantiene y se cambian solo los acentos.

---

## 4. Tipografías

| Uso | Fuente | Alternativa |
|---|---|---|
| Títulos y logo | **Fraunces** (serif elegante) | Playfair Display |
| Textos, listas, botones | **DM Sans** (sans limpia) | Outfit / Inter |

Las dos son gratuitas en Google Fonts y están en Canva.

> Nota: en el flyer, Canva eligió una serif y una sans de estilo muy parecido a estas. Para confirmar el nombre exacto, en Canva tocá el título "Newenken" y fijate el nombre de la fuente arriba. Si te gusta más esa, reemplazala en esta tabla y usala siempre.

**Reglas de escritura**
- Mayúscula solo en la primera letra (formato oración): "Promo navideña", "Maní con cáscara".
- Nada de textos completos en mayúscula.
- Títulos en Fraunces, todo lo demás en DM Sans.
- Listas de productos alineadas a la izquierda, mismo tamaño para todos.

---

## 5. Contraste (legibilidad)

Todas estas combinaciones cumplen el estándar de accesibilidad WCAG AA para texto normal (4,5:1 o más):

- Verde pino sobre crema: 11:1
- Verde pino sobre cualquier pastel de productos: entre 8,4 y 9,8:1
- Crema sobre verde pino: 11:1
- Terracota `#9A4632` sobre crema: 5,7:1

El mostaza `#C9A35A` no alcanza para texto: usalo solo en líneas, íconos y adornos.

---

## 6. Para la web (CSS)

```css
:root {
  /* Base */
  --nw-crema: #F7F1E6;
  --nw-kraft: #EFE4D2;
  --nw-pino: #1F3A2E;
  --nw-tostado: #4A3426;
  --nw-terracota: #9A4632;
  --nw-mostaza: #C9A35A;

  /* Pasteles de productos */
  --nw-almendra: #F1D9CB;
  --nw-mani: #F3E4BF;
  --nw-damasco: #F6D3B8;
  --nw-pistacho: #D6E2C4;
  --nw-pasa: #DCD2E4;

  /* Temporada: Navidad */
  --nw-navidad-rojo: #A23B2A;
  --nw-navidad-dorado: #C9A35A;

  /* Tipografías */
  --nw-font-titulos: "Fraunces", "Playfair Display", Georgia, serif;
  --nw-font-texto: "DM Sans", "Inter", system-ui, sans-serif;
}
```

```html
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600&family=DM+Sans:wght@400;500;700&display=swap" rel="stylesheet">
```
