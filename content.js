let activeDescription = null;
let button = null;
let simplified = null;
let currentPath = "";
function initialize() {
    const description = document.querySelector(
        '[data-track-load="description_content"]'
    );
    if (
        description === activeDescription &&
        currentPath === location.pathname &&
        button?.isConnected &&
        simplified?.isConnected
    ) {
        return;
    }
    // Clean up the previous problem
    activeDescription?.classList.remove("leetsimple-hidden");
    button?.remove();
    simplified?.remove();

    activeDescription = null;
    button = null;
    simplified = null;
    currentPath = location.pathname;

    if (!description) return;

    activeDescription = description;

    button = document.createElement("button");
    button.id = "leetsimple-toggle";
    button.innerText = "Simplify";

    simplified = document.createElement("div");
    simplified.innerText = "This is a simplified problem!";
    simplified.classList.add("leetsimple-hidden");

    description.before(button);
    description.after(simplified);

    let isSimplified = false;

    button.addEventListener("click", () => {
        isSimplified = !isSimplified;

        description.classList.toggle(
            "leetsimple-hidden", isSimplified
        );

        simplified.classList.toggle(
            "leetsimple-hidden", !isSimplified
        );

        button.innerText = isSimplified
            ? "Show Original"
            : "Simplify";
    });
}

initialize();

const observer = new MutationObserver(initialize);

observer.observe(document.body, {
    childList: true,
    subtree: true
});

// Detect URL changes even without DOM mutations
// setInterval(() => {
//     if (currentPath !== location.pathname) {
//         initialize();
//     }
// }, 500);
