"""Agrupamento não supervisionado dos metadados dos posts do Pet Joyful."""

import argparse
import json
from collections import Counter
from pathlib import Path
import sys

LOCAL_DEPS = Path(__file__).with_name(".deps")
if LOCAL_DEPS.is_dir():
    sys.path.insert(0, str(LOCAL_DEPS))

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from threadpoolctl import threadpool_limits

OUTPUT = Path(__file__).with_name("output")


def read_posts(path):
    records = json.loads(path.read_text(encoding="utf-8-sig"))
    if not isinstance(records, list) or len(records) < 3:
        raise ValueError("A entrada deve conter pelo menos três posts.")
    posts = pd.DataFrame(records)
    required = ["id", "ativo", "categoria", "visualizacoes"]
    if not set(required).issubset(posts.columns) or posts[required].isna().any().any():
        raise ValueError("A entrada precisa de id, categoria, ativo e visualizacoes preenchidos.")
    if posts["id"].duplicated().any() or not posts["ativo"].map(lambda x: type(x) is bool).all():
        raise ValueError("Os IDs devem ser únicos e ativo deve ser booleano.")
    views = pd.to_numeric(posts["visualizacoes"], errors="raise")
    if not np.isfinite(views).all() or (views < 0).any() or (views % 1 != 0).any():
        raise ValueError("Visualizações devem ser contagens inteiras não negativas.")
    posts["visualizacoes"] = views.astype(int)
    return posts[required]


def prepared_features(posts, categories):
    original = posts["categoria"]
    if categories is None:
        ranked = sorted(Counter(original).items(), key=lambda item: (-item[1], item[0]))
        if len(ranked) > 5:
            categories = [name for name, _ in ranked if name != "outros"][:4] + ["outros"]
        else:
            categories = [name for name, _ in ranked]
            for name in ["adocao", "dica", "foto", "evento", "outros", "perdido", "encontrado"]:
                if len(categories) == 5:
                    break
                if name not in categories:
                    categories.append(name)
    if len(set(categories)) != 5:
        raise ValueError("Informe exatamente cinco categorias distintas.")
    unknown = ~original.isin(categories)
    if unknown.any() and "outros" not in categories:
        raise ValueError('Inclua "outros" para agrupar categorias fora das cinco escolhidas.')
    normalized = original.where(~unknown, "outros").rename("categoria")
    if normalized.isna().any():
        raise ValueError("Existem categorias inválidas.")
    encoder = OneHotEncoder(categories=[categories], sparse_output=False, dtype=int)
    encoded = encoder.fit_transform(normalized.to_frame())
    names = encoder.get_feature_names_out()
    matrix = pd.DataFrame(encoded, columns=names)
    matrix["visualizacoes"] = posts["visualizacoes"]
    matrix["ativo"] = posts["ativo"].astype(int)

    standardized = matrix.astype(float)
    standardized["visualizacoes"] = StandardScaler().fit_transform(matrix[["visualizacoes"]]).ravel()
    return matrix, standardized, normalized, categories, sorted(original[unknown].unique())


def fit_clusters(matrix):
    max_k = min(10, len(matrix) - 1, len(matrix.drop_duplicates()))
    if max_k < 2:
        raise ValueError("A base tem menos de dois vetores distintos para agrupar.")
    trials = []
    with threadpool_limits(limits=1):
        for k in range(1, max_k + 1):
            model = KMeans(n_clusters=k, n_init=10, random_state=42)
            assignments = model.fit_predict(matrix)
            silhouette = float(silhouette_score(matrix, assignments)) if k >= 2 else None
            trials.append((model, assignments, {
                "k": k, "inercia": float(model.inertia_), "silhueta": silhouette,
            }))
    model, assignments, _ = max(trials[1:], key=lambda trial: trial[2]["silhueta"])
    return model, assignments, [trial[2] for trial in trials]


def plot_evaluation(metrics, chosen):
    figure, axes = plt.subplots(1, 2, figsize=(10, 3.6), layout="constrained")
    ks = [row["k"] for row in metrics]
    axes[0].plot(ks, [row["inercia"] for row in metrics], "o-", color="#14663f")
    axes[0].set(title="Método do cotovelo", ylabel="Inércia", xlabel="Número de grupos (k)", xticks=ks)
    scores = [row for row in metrics if row["silhueta"] is not None]
    axes[1].plot([row["k"] for row in scores], [row["silhueta"] for row in scores], "o-", color="#176c83")
    axes[1].axvline(chosen, color="#784911", linestyle="--", label=f"k selecionado = {chosen}")
    axes[1].set(title="Silhueta por número de grupos", ylabel="Silhueta", xlabel="Número de grupos (k)", xticks=ks[1:])
    axes[1].legend(frameon=False)
    for axis in axes:
        axis.grid(axis="y", alpha=0.24)
    figure.savefig(OUTPUT / "avaliacao-kmeans.png", dpi=180, facecolor="white")
    plt.close(figure)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, default=OUTPUT / "posts-metadata.json")
    parser.add_argument("--categories", nargs=5, metavar="CATEGORIA")
    args = parser.parse_args()
    posts = read_posts(args.input)
    matrix, scaled, normalized, categories, merged = prepared_features(posts, args.categories)
    model, assignments, metrics = fit_clusters(scaled)

    OUTPUT.mkdir(exist_ok=True)
    matrix.to_csv(OUTPUT / "matriz-x.csv", index=False, encoding="utf-8-sig")
    result = posts.assign(categoria_codificada=normalized, cluster=assignments + 1)
    result.to_csv(OUTPUT / "posts-agrupados.csv", index=False, encoding="utf-8-sig")
    groups = []
    for group_id, group in result.groupby("cluster"):
        groups.append({
            "cluster": int(group_id),
            "posts": len(group),
            "categorias": dict(sorted(Counter(group["categoria_codificada"]).items())),
            "ativos": int(group["ativo"].sum()),
            "visualizacoes_media": float(group["visualizacoes"].mean()),
            "visualizacoes_mediana": float(group["visualizacoes"].median()),
            "visualizacoes_min": int(group["visualizacoes"].min()),
            "visualizacoes_max": int(group["visualizacoes"].max()),
        })
    report = {
        "posts": len(posts),
        "colunas_x": list(matrix.columns),
        "categorias_codificadas": categories,
        "categorias_originais": dict(sorted(Counter(posts["categoria"]).items())),
        "categorias_mescladas_em_outros": merged,
        "colunas_constantes": [column for column in matrix if matrix[column].nunique() == 1],
        "ativos": int(posts["ativo"].sum()),
        "inativos": int((~posts["ativo"]).sum()),
        "posts_com_zero_visualizacoes": int((posts["visualizacoes"] == 0).sum()),
        "k_escolhido": model.n_clusters,
        "avaliacao_k": metrics,
        "grupos": groups,
    }
    (OUTPUT / "relatorio.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    plot_evaluation(metrics, model.n_clusters)
    print(json.dumps(report, ensure_ascii=True, indent=2))


if __name__ == "__main__":
    main()
