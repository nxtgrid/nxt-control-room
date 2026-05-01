export const pdRepo = {
  getPdSite(id) {
    return this.client
      .from('pd_sites')
      .select(`
        name,
        location_geom,
        outline_geom,
        operations_grid_id,
        organization:organizations (
          id, name
        ),
        pd_flow_id
      `)
      .eq('id', id)
      .maybeSingle()
      .then(this.handleResponse)
    ;
  },

  getPdFlowActions(id) {
    return this.client
      .from('pd_flows')
      .select(`
        pd_actions(
          key,
          name,
          status:pd_action_status,
          type:pd_action_type,
          depends_on,
          latest_document:latest_pd_document_id(
            id
          )
        )
      `)
      .eq('id', id)
      .maybeSingle()
      .then(this.handleResponse)
    ;
  },
};
