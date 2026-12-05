-- Tighten material compatibility so SS-only products never offer MS, and truss/MS-heavy categories reflect realistic grades
DELETE FROM product_materials pm
USING products p
JOIN materials m ON m.code = 'MS'
WHERE pm.product_id = p.id
  AND pm.material_id = m.id
  AND (
    LOWER(p.slug) LIKE 'ss-%'
    OR LOWER(p.name) LIKE 'ss %'
  );
