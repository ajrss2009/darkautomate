/* Abre o editor já no estilo Storyboarder: sala grid + manequim branco */
(function () {
  setTimeout(() => {
    try {
      for (const o of [...objects]) scene.remove(o);
      objects.length = 0;
      scene.background.set('#e9e9e9'); scene.fog.color.set('#e9e9e9');
      const grid = new THREE.GridHelper(40, 40, 0x9aa3ad, 0xc4c9cf); grid.position.y = .01; scene.add(grid);
      const room = new THREE.Mesh(new THREE.BoxGeometry(40, 14, 40), new THREE.MeshStandardMaterial({ color: '#dedede', side: THREE.BackSide, roughness: 1 }));
      room.position.y = 7; scene.add(room);
      const dl = new THREE.DirectionalLight('#ffffff', 1.8); dl.position.set(-6, 12, 8); scene.add(dl);
      if (window.__newMannequin) window.__newMannequin();
      orbit.target.set(0, 1.1, 0); orbit.r = 6.5; orbit.th = .35; orbit.ph = 1.25; updateCam();
      renderer.render(scene, camera);
      if (typeof log === 'function') log('cena Storyboarder: sala grid + manequim');
    } catch (e) { }
  }, 700);
})();
