use serde::{Deserialize, Serialize};
use std::collections::HashMap;

pub type DancerId = u32;
pub type FormationId = u32;

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct Position {
    // Stage units, not pixels
    pub x: f32,
    pub y: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Dancer {
    pub id: DancerId,
    pub name: String,
    pub color: String, // hex number for color
}

fn default_width_sections() -> u32 { 10 }
fn default_depth_sections() -> u32 { 4 }
fn default_transition_secs() -> f32 { 2.0 }
fn default_hold_secs() -> f32 { 2.0 }

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Formation {
    pub id: FormationId,
    pub name: String,
    pub positions: HashMap<DancerId, Position>,
    #[serde(default = "default_transition_secs")]
    pub transition_secs: f32,
    #[serde(default = "default_hold_secs")]
    pub hold_secs: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Show {
    pub version: u32,
    pub name: String,
    pub stage_width: f32,
    pub stage_depth: f32,
    #[serde(default = "default_width_sections")]
    pub width_sections: u32,
    #[serde(default = "default_depth_sections")]
    pub depth_sections: u32,
    pub dancers: Vec<Dancer>,
    pub formations: Vec<Formation>,
    pub next_dancer_id: DancerId,
    pub next_formation_id: FormationId,
}
