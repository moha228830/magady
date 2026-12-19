module.exports=[65795,a=>{"use strict";a.s(["I",0,a=>`%${a.replace(/[\\%_]/g,"\\$&")}%`,"v",0,function(a){let b=a.replace(/^\uFEFF/,""),c=b.split(/\r?\n/,1)[0],d=[",",";","	"].reduce((a,b)=>c.split(b).length>c.split(a).length?b:a),e=[],f=[],g="",h=!1,i=()=>{e.push([...f,g]),f=[],g=""};for(let a=0;a<b.length;a++){let c=b[a];h?'"'!==c?g+=c:'"'===b[a+1]?g+=b[++a]:h=!1:'"'!==c||g?c===d?(f.push(g),g=""):"\n"===c?i():"\r"!==c&&(g+=c):h=!0}return(g||f.length)&&i(),e}])},90418,a=>{"use strict";var b=a.i(99300);let c="status NOT IN ('cancelled','returned')",d="subtotal_fils - discount_fils",e=`created_at >= $1::text::date::timestamp AT TIME ZONE 'Asia/Dubai'
  AND created_at < ($2::text::date + 1)::timestamp AT TIME ZONE 'Asia/Dubai'`;async function f(a,b){let[f]=await a.query(`SELECT COALESCE(sum(${d}) FILTER (WHERE ${c}), 0)::float8 AS sales,
       (count(*) FILTER (WHERE ${c}))::int AS orders, count(*)::int AS received,
       (count(*) FILTER (WHERE NOT (${c})))::int AS lost,
       COALESCE(sum(discount_fils) FILTER (WHERE ${c}), 0)::float8 AS discounts,
       COALESCE(sum((SELECT sum(qty) FROM order_items WHERE order_id = orders.id)) FILTER (WHERE ${c}), 0)::int AS units,
       count(DISTINCT phone)::int AS customers
     FROM orders WHERE ${e}`,[b.from,b.to]);return f}async function g(a){let[b]=await a.query(`SELECT COALESCE(max(id), 0)::int AS latest, (count(*) FILTER (WHERE status = 'pending'))::int AS orders,
       (SELECT count(*) FROM reviews WHERE status = 'pending')::int AS reviews,
       (SELECT count(*) FROM rescuers WHERE status = 'pending')::int AS rescuers
     FROM orders`);return b}async function h(a){let[c]=await a.query(`SELECT (count(*) FILTER (WHERE stock - reserved BETWEEN 1 AND ${b.x}))::int AS low,
       (count(*) FILTER (WHERE stock - reserved <= 0))::int AS out,
       (count(*) FILTER (WHERE stock IS NULL))::int AS uncounted, (count(*) FILTER (WHERE hidden))::int AS hidden
     FROM products`);return c}a.s(["j",0,function(a,b){return a.query(`SELECT status, count(*)::int AS n FROM orders WHERE ${e} GROUP BY status`,[b.from,b.to])},"l",0,function(a,b){return a.query(`SELECT (created_at AT TIME ZONE 'Asia/Dubai')::date::text AS day, sum(${d})::float8 AS sales, count(*)::int AS orders
     FROM orders WHERE ${c} AND ${e} GROUP BY 1 ORDER BY 1`,[b.from,b.to])},"H",0,function(a,b){return a.query(`SELECT emirate, sum(${d})::float8 AS sales, count(*)::int AS orders
     FROM orders WHERE ${c} AND ${e} GROUP BY emirate ORDER BY sales DESC, emirate`,[b.from,b.to])},"n",0,f,"i",0,h,"E",0,function(a,b,d){return a.query(`SELECT handle, (array_agg(title ORDER BY id DESC))[1] AS title, (array_agg(image ORDER BY id DESC))[1] AS image,
       sum(qty)::int AS units, sum(qty * unit_fils)::float8 AS sales
     FROM order_items JOIN orders ON id = order_id
     WHERE ${c} AND ${e} GROUP BY handle ORDER BY sales DESC, handle LIMIT $3`,[b.from,b.to,d])},"k",0,g])}];

//# sourceMappingURL=src_server_1qodcmm4ua5n8._.js.map