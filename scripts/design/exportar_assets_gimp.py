# Exporta los recursos gráficos de la web desde GIMP (modo batch):
#   1) Emblema FICCT Sans Frontiers recortado como parche con borde rojo y fondo transparente.
#   2) Panel del celular con la arena 3v3 (sacado del afiche del torneo hecho en GIMP).
# Uso: gimp-console-3.2.exe -i --batch-interpreter=python-fu-eval -b "exec(open(r'...exportar_assets_gimp.py',encoding='utf-8').read())" --quit
import gi, traceback
gi.require_version('Gimp', '3.0')
gi.require_version('Gegl', '0.4')
from gi.repository import Gimp, Gegl, Gio

RUN = Gimp.RunMode.NONINTERACTIVE
DESK = r"C:/Users/Usuario/Desktop"
OUT = DESK + r"/Proyectos Web/BrawlStarsCompetitive/scripts/design/out"
LOGO = DESK + r"/Publicacion_Dia_Ing_Sistemas/recursos/logo/emblema_original.webp"
AFICHE = DESK + r"/Publicacion_Torneo_Brawl/Torneo_Brawl_Stars_EDITABLE.xcf"

def col(h):
    return Gegl.Color.new(h)

def save_png(img, path):
    dup = img.duplicate()
    dup.merge_visible_layers(Gimp.MergeType.CLIP_TO_IMAGE)
    Gimp.file_save(RUN, dup, Gio.File.new_for_path(path), None)
    dup.delete()

try:
    # ---------- 1) Emblema como parche ----------
    img = Gimp.file_load(RUN, Gio.File.new_for_path(LOGO))
    emb = img.get_layers()[0]
    if not emb.has_alpha():
        emb.add_alpha()
    P = 70  # margen para el borde
    img.resize(img.get_width() + 2 * P, img.get_height() + 2 * P, P, P)
    emb.resize_to_image_size()
    tmp = emb.copy(); img.insert_layer(tmp, None, 0)
    tmp.threshold(Gimp.HistogramChannel.VALUE, 0.10, 1.0)
    img.select_color(Gimp.ChannelOps.REPLACE, tmp, col("#ffffff"))
    img.remove_layer(tmp)
    Gimp.Selection.grow(img, 40); Gimp.Selection.shrink(img, 26); Gimp.Selection.sharpen(img)
    sel = Gimp.Selection.save(img)
    emb.add_mask(emb.create_mask(Gimp.AddMaskType.SELECTION))
    W, H = img.get_width(), img.get_height()
    def layer(name):
        l = Gimp.Layer.new(img, name, W, H, Gimp.ImageType.RGBA_IMAGE, 100.0, Gimp.LayerMode.NORMAL)
        img.insert_layer(l, None, 1)
        l.fill(Gimp.FillType.TRANSPARENT)
        return l
    parche = layer("parche")
    Gimp.context_set_foreground(col("#050505")); parche.edit_fill(Gimp.FillType.FOREGROUND)
    rojo = layer("borde rojo")
    img.reorder_item(rojo, None, 2)
    Gimp.Selection.grow(img, 18)
    Gimp.context_set_foreground(col("#c8102e")); rojo.edit_fill(Gimp.FillType.FOREGROUND)
    Gimp.Selection.none(img)
    img.crop(W - 2 * P + 60, H - 2 * P + 60, P - 30, P - 30)
    save_png(img, OUT + "/emblema-parche.png")
    img.delete()

    # ---------- 2) Panel del celular desde el afiche ----------
    img = Gimp.file_load(RUN, Gio.File.new_for_path(AFICHE))
    def walk(items):
        for it in items:
            yield it
            if isinstance(it, Gimp.GroupLayer):
                yield from walk(it.get_children())
    for it in walk(img.get_layers()):
        n = it.get_name()
        if n in ("FONDO", "TITULAR", "DATOS DEL TORNEO", "EMBLEMA FICCT SANS FRONTIERS", "PIE", "ETIQUETA MODALIDAD"):
            it.set_visible(False)
    img.crop(2160, 1260, 0, 700)
    save_png(img, OUT + "/panel-celular.png")
    img.delete()
    print("OK assets")
except Exception:
    traceback.print_exc()
