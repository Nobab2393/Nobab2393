import os
import confession_film as cf

cf.render(os.path.join(cf.BUILD, "confession-part1-v2.mp4"))
print("done", flush=True)
