const validate = /^[\d+\-*/()\s]+$/;
const btn = document.getElementById("generateTreeBtn");
const tree = document.getElementById("expressionTree");

// --- 1. Tokenizar (ahora soporta paréntesis) ---
function tokenizar(expression) {
  return expression
    .match(/\d+|[+\-*/()]|\s+/g)
    .map((t) => t.trim())
    .filter(Boolean)
    .filter((t) => t !== " ");
}

// --- 2. Construir árbol de expresión con precedencia y paréntesis ---
function construirArbol(tokens) {
  function parseExpr(tokens, minPrec = 0) {
    let node;
    if (tokens[0] === "(") {
      tokens.shift();
      node = parseExpr(tokens);
      if (tokens[0] !== ")") {
        alert("Paréntesis no balanceados");
        throw new Error("Paréntesis no balanceados");
      }
      tokens.shift();
    } else {
      node = { tipo: "hoja", valor: tokens.shift() };
    }

    while (tokens.length) {
      let op = tokens[0];
      let prec = getPrecedencia(op);
      if (prec < minPrec) break;
      tokens.shift();
      let right = parseExpr(tokens, prec + (isLeftAssoc(op) ? 1 : 0));
      node = {
        tipo: "operador",
        valor: op,
        izquierda: node,
        derecha: right,
      };
    }
    return node;
  }

  function getPrecedencia(op) {
    if (op === "+" || op === "-") return 1;
    if (op === "*" || op === "/") return 2;
    return -1;
  }
  function isLeftAssoc(op) {
    return true;
  }

  let tokensCopy = tokens.slice();
  let arbol = parseExpr(tokensCopy);
  if (tokensCopy.length) {
    alert("Expresión inválida");
    throw new Error("Expresión inválida");
  }
  return arbol;
}

// --- 3. Calcular posiciones de nodos ---
function calcularPosiciones(node, x, y, posiciones, sepX = 60, sepY = 70) {
  function asignarPosiciones(n, x, y, posiciones, minX) {
    if (!n) return { nextX: minX, center: minX };

    if (!n.izquierda && !n.derecha) {
      posiciones.push({ node: n, x: minX, y });
      return { nextX: minX + sepX, center: minX };
    }

    let left = n.izquierda
      ? asignarPosiciones(n.izquierda, x, y + sepY, posiciones, minX)
      : { nextX: minX, center: minX };
    let right = n.derecha
      ? asignarPosiciones(n.derecha, x, y + sepY, posiciones, left.nextX)
      : { nextX: left.nextX, center: left.nextX };

    let center;
    if (n.izquierda && n.derecha) {
      center = (left.center + right.center) / 2;
    } else if (n.izquierda) {
      center = left.center;
    } else {
      center = right.center;
    }

    posiciones.push({ node: n, x: center, y });
    return { nextX: right.nextX, center };
  }

  posiciones.length = 0;
  asignarPosiciones(node, x, y, posiciones, 0);
  return posiciones.length;
}

// --- 4. Renderizar árbol como SVG ---
function renderArbolSVG(root) {
  if (!root) return "";

  let posiciones = [];
  calcularPosiciones(root, 400, 40, posiciones);
  let svgHeight = Math.max(...posiciones.map((p) => p.y)) + 80;

  let lines = posiciones
    .flatMap((p) => {
      let arr = [];
      if (p.node.izquierda) {
        let child = posiciones.find((h) => h.node === p.node.izquierda);
        arr.push(
          `<line x1="${p.x + 30}" y1="${p.y}" x2="${child.x + 30}" y2="${child.y}" stroke="#bbb" stroke-width="2"/>`
        );
      }
      if (p.node.derecha) {
        let child = posiciones.find((h) => h.node === p.node.derecha);
        arr.push(
          `<line x1="${p.x + 30}" y1="${p.y}" x2="${child.x + 30}" y2="${child.y}" stroke="#bbb" stroke-width="2"/>`
        );
      }
      return arr;
    })
    .join("");

  let nodes = posiciones
    .map(
      (p) => `
      <g>
        <circle cx="${p.x + 30}" cy="${p.y}" r="24"
          fill="${p.node.tipo === "operador" ? "#f5c4e3ff" : "#e3f2fd"}"
          stroke="${p.node.tipo === "operador" ? "#f736c3ff" : "#90caf9"}"
          stroke-width="3"/>
        <text x="${p.x + 30}" y="${p.y + 6}" text-anchor="middle"
          font-size="20" font-weight="bold"
          fill="${p.node.tipo === "operador" ? "#ff02bcff" : "#1565c0"}">
          ${p.node.valor}
        </text>
      </g>`
    )
    .join("");

  return `<svg width="600" height="${svgHeight}">${lines}${nodes}</svg>`;
}

// --- 5. Recorridos ---
function preorden(node) {
  if (!node) return [];
  return [node.valor].concat(preorden(node.izquierda), preorden(node.derecha));
}

function inorden(node) {
  if (!node) return [];
  return [].concat(inorden(node.izquierda), [node.valor], inorden(node.derecha));
}

function postorden(node) {
  if (!node) return [];
  return [].concat(postorden(node.izquierda), postorden(node.derecha), [node.valor]);
}

// --- 6. Evento principal ---
btn.addEventListener("click", () => {
  let expression = document.getElementById("expressionInput").value;
  if (!validate.test(expression)) {
    alert("No cumple con el formato esperado.");
    return;
  }

  let tokens = tokenizar(expression);
  let arbol = construirArbol(tokens);
  tree.innerHTML = renderArbolSVG(arbol);

  // Mostrar recorridos
  document.getElementById("preorden").textContent =
    "Preorden: " + preorden(arbol).join(" ");
  document.getElementById("inorden").textContent =
    "Inorden: " + inorden(arbol).join(" ");
  document.getElementById("postorden").textContent =
    "Postorden: " + postorden(arbol).join(" ");
});
