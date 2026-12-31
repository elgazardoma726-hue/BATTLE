"""Create the BATTLE neon portal in Blender and export the WebGL mesh."""
import bpy, math, json
from pathlib import Path
from mathutils import Vector

out = Path(__file__).resolve().parent
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

def material(name, rgb, metallic, emission=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*rgb,1)
    m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value=(*rgb,1)
    p.inputs["Metallic"].default_value=metallic
    p.inputs["Roughness"].default_value=.24
    p.inputs["Emission Color"].default_value=(*rgb,1)
    p.inputs["Emission Strength"].default_value=emission
    return m

metal=material("Obsidian titanium",(.045,.07,.16),.85)
silver=material("Pearl edge",(.48,.58,.85),.88)
cyan=material("Neon cyan",(.025,.85,1),.4,3)
pink=material("Neon magenta",(.8,.035,.38),.45,2)
art=[]
def xyz(x,y,z):
    return (x,-z,y)
def mesh_obj(name, points, faces, mat, smooth=False):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([xyz(*p) for p in points],[],faces)
    mesh.update()
    ob=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(ob)
    mesh.materials.append(mat)
    for p in mesh.polygons: p.use_smooth=smooth
    art.append(ob)
    return ob

def band(name,r0,r1,z0,z1,start,end,steps,mat):
    pts=[]
    for i in range(steps+1):
        a=start+(end-start)*i/steps
        for r,z in [(r0,z0),(r1,z0),(r1,z1),(r0,z1)]:
            pts.append((r*math.cos(a),r*math.sin(a),z))
    faces=[]
    for i in range(steps):
        for j in range(4):
            faces.append((i*4+j,(i+1)*4+j,(i+1)*4+(j+1)%4,i*4+(j+1)%4))
    faces.extend([(3,2,1,0),tuple(steps*4+j for j in range(4))])
    return mesh_obj(name,pts,faces,mat)

tau=math.tau
band("Six sided armored frame",2.55,2.91,-.25,.23,0,tau,6,metal)
band("Titanium outer lip",2.89,2.96,.18,.27,0,tau,6,silver)
band("Cyan hex trace",2.59,2.64,.23,.28,0,tau,6,cyan)
band("Inner concentric rail",2.19,2.24,-.14,.1,0,tau,128,silver)
band("Inner light rail",2.06,2.085,.02,.06,0,tau,128,cyan)
for i in range(24):
    a=tau*i/24
    band(f"Segment {i:02}",2.27,2.48,-.1,.13,a+.018,a+tau/24-.018,5,
         pink if i%4==0 else cyan if i%4==2 else metal)
for i in range(48):
    a=tau*i/48
    band(f"Indicator {i:02}",1.87,1.94,0,.045,a+.012,a+tau/48-.025,2,
         cyan if i%3 else pink)
for i in range(6):
    a=tau*i/6
    band(f"Frame joint {i}",2.67,3.05,-.3,.31,a-.035,a+.035,2,pink if i%2 else cyan)
points=[(0,1.02,0),(.57,0,0),(0,-1.02,0),(-.57,0,0),(0,0,.52),(0,0,-.52)]
faces=[(0,1,4),(1,2,4),(2,3,4),(3,0,4),(1,0,5),(2,1,5),(3,2,5),(0,3,5)]
mesh_obj("Floating crystal core",points,faces,cyan)

def aim(o):
    o.rotation_euler=(-o.location).to_track_quat("-Z","Y").to_euler()
bpy.ops.object.camera_add(location=(0,-11,2))
camera=bpy.context.object
aim(camera)
bpy.context.scene.camera=camera
for loc,col,power in [((3,-5,5),(.1,.7,1),900),((-4,-3,2),(1,.08,.4),700)]:
    bpy.ops.object.light_add(type="AREA",location=loc)
    light=bpy.context.object
    light.data.energy=power
    light.data.color=col
    light.data.size=4
    aim(light)
bpy.ops.object.select_all(action="DESELECT")
for o in art: o.select_set(True)
bpy.context.view_layer.objects.active=art[0]
bpy.ops.wm.save_as_mainfile(filepath=str(out/"neon-portal.blend"))
bpy.ops.export_scene.gltf(filepath=str(out/"neon-portal.glb"),export_format="GLB",use_selection=True)

groups={}
for o in art:
    m=o.data
    m.calc_loop_triangles()
    mat=m.materials[0]
    g=groups.setdefault(mat.name,{"color":list(mat.diffuse_color[:3]),"positions":[],"normals":[]})
    for tri in m.loop_triangles:
        poly=m.polygons[tri.polygon_index]
        for idx in tri.vertices:
            v=m.vertices[idx]
            normal=v.normal if poly.use_smooth else poly.normal
            g["positions"].extend([round(v.co.x,5),round(v.co.z,5),round(-v.co.y,5)])
            g["normals"].extend([round(normal.x,5),round(normal.z,5),round(-normal.y,5)])
with (out/"neon-scene.js").open("w",encoding="utf8") as f:
    f.write("window.SCENE_MESH=")
    json.dump(list(groups.values()),f,separators=(",",":"))
    f.write(";\n")
