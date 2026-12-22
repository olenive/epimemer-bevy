//! Offline checkpoints for the history of computing tour (DESIGN.md §14).
//! The same chapter numbers and coordinates drive both the article and Bevy.
//! There is no network transport or saved topic map in this mode.

use bevy::prelude::{Resource, Vec3};
use serde::Deserialize;

use crate::apply::RefetchSeed;
use crate::hub::{EdgeView, NodeType, NodeView, SessionInfo, Snapshot, parse_timestamp};
use crate::layout::{self, Filing, SeedPlace};
use crate::reload::{self, Catalogue, Prepared};

#[derive(Resource)]
pub struct Offline;

#[derive(Deserialize)]
struct Story {
    sources: std::collections::HashMap<String, (String, String)>,
    nodes: Vec<Node>,
    edges: Vec<Edge>,
}

#[derive(Deserialize)]
struct Node {
    id: String,
    label: String,
    kind: NodeType,
    year: u16,
    chapter: u8,
    detail: String,
    source: String,
    topic: Option<String>,
    x: f32,
    y: f32,
}

#[derive(Deserialize)]
struct Edge {
    from: String,
    to: String,
    kind: String,
    chapter: u8,
}

const STORY: &str = include_str!("../tour/story.json");

fn timestamp(year: u16) -> String {
    format!("{year:04}-01-01T00:00:00Z")
}

/// The tour uses the recorded axis as a ruler in years. Keep the same origin,
/// scale and floor positions even when later chapters add earlier evidence.
pub fn chapter(number: u8) -> Result<(Prepared, Catalogue), String> {
    let story: Story = serde_json::from_str(STORY).map_err(|error| error.to_string())?;
    let graph = format!("Computing tour {number}/8");
    let mut seed = RefetchSeed::default();
    seed.layout.time = layout::time_axis(
        story
            .nodes
            .iter()
            .filter_map(|n| parse_timestamp(&timestamp(n.year))),
        60.0,
    );
    seed.claim_axis = seed.layout.time;
    let mut nodes = Vec::new();
    let mut years = std::collections::HashMap::new();
    for node in story.nodes.into_iter().filter(|n| n.chapter <= number) {
        let created_at = timestamp(node.year);
        let date =
            parse_timestamp(&created_at).ok_or_else(|| format!("Invalid year for {}", node.id))?;
        let position = Vec3::new(
            (node.x - 400.0) / 6.0,
            layout::time_y(&seed.layout.time, date),
            (node.y - 220.0) / 6.0,
        );
        let (source, _) = story
            .sources
            .get(&node.source)
            .ok_or_else(|| format!("Unknown tour source {}", node.source))?;
        years.insert(node.id.clone(), node.year);
        seed.layout.places.insert(
            node.id.clone(),
            SeedPlace {
                position,
                topic: node.topic,
                filing: Filing::Filed,
                settled: true,
            },
        );
        nodes.push(NodeView {
            node_id: node.id,
            node_type: node.kind,
            content: node.label,
            description: node.detail,
            status: "active".into(),
            source_id: None,
            extraction_method: "Tour example. Each year is plotted at 1 January.".into(),
            confidence: None,
            retrieved_at: None,
            created_at,
            graph: graph.clone(),
            metadata: [("Source".to_owned(), source.clone().into())]
                .into_iter()
                .collect(),
        });
    }
    let mut edges = Vec::new();
    for (i, edge) in story
        .edges
        .into_iter()
        .enumerate()
        .filter(|(_, e)| e.chapter <= number)
    {
        let when = |id: &str| {
            years
                .get(id)
                .copied()
                .ok_or_else(|| format!("Unknown tour node {id} in chapter {number}"))
        };
        let created_at = timestamp(when(&edge.from)?.max(when(&edge.to)?));
        edges.push(EdgeView {
            edge_id: format!("tour-{i}"),
            src_id: edge.from,
            dst_id: edge.to,
            edge_type: edge.kind,
            weight: 1.0,
            validity: Vec::new(),
            created_at,
            graph: graph.clone(),
            metadata: Default::default(),
        });
    }
    let snapshot = Snapshot {
        graph: graph.clone(),
        schema_version: None,
        nodes,
        edges,
        timelines: Vec::new(),
        metacontexts: Vec::new(),
    };
    let prepared = reload::prepare_seeded(&snapshot, Some(&seed), None)?;
    // The local session only identifies the graph in the shared UI.
    let catalogue = Catalogue {
        graph: graph.clone(),
        hub: String::new(),
        sessions: Vec::new(),
        browsing: String::new(),
        graphs: None,
        session: SessionInfo {
            session_id: "tour".into(),
            backend: "offline".into(),
            active_graph: graph,
            connected: false,
            pid: 0,
            started_at: String::new(),
            last_event_at: None,
            schema_version: None,
        },
    };
    Ok((prepared, catalogue))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tour_claims_stand_under_their_topic_for_filters_and_camera_fits() {
        let (page, _) = chapter(8).unwrap();
        for (i, kind) in page.index.kinds.iter().enumerate() {
            if *kind != layout::Kind::Topic {
                let topic = page.index.filing[i].expect("each tour claim belongs to a topic");
                assert!(page.places.topics[&topic].members.contains(&i));
            }
        }
        let note = page.index.by_id["note"];
        assert_eq!(page.index.filing[note], Some(page.index.by_id["babbage"]));
    }

    #[test]
    fn tour_checkpoints_retain_each_node_position_and_only_show_current_evidence() {
        let story: Story = serde_json::from_str(STORY).unwrap();
        let mut previous: Vec<(String, Vec3)> = Vec::new();
        for chapter_number in 1..=8 {
            let (page, catalogue) = chapter(chapter_number).unwrap();
            assert!(catalogue.sessions.is_empty());
            assert!(catalogue.hub.is_empty());
            assert_eq!(
                page.nodes.len(),
                story
                    .nodes
                    .iter()
                    .filter(|n| n.chapter <= chapter_number)
                    .count()
            );
            assert_eq!(
                page.index.edges.edges.len(),
                story
                    .edges
                    .iter()
                    .filter(|e| e.chapter <= chapter_number)
                    .count()
            );
            for (id, position) in previous {
                let old = page.index.by_id[&id];
                assert_eq!(page.places.points[old], position);
            }
            previous = page
                .index
                .ids
                .iter()
                .cloned()
                .zip(page.places.points.iter().copied())
                .collect();
        }
    }
}
