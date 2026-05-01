import { baseSupabaseRepo, isOrgNxtGrid } from '@nxt/libraries/api-connection';
import { pdRepo } from './supaSubRepos/pdRepo';

export const supabaseRepo = {
  ...baseSupabaseRepo,

  ...pdRepo,

  getMeter(id) {
    return this.client
      .from('meters')
      .select(`
        id,
        external_reference,
        nickname,
        is_starred,
        communication_protocol,
        is_cabin_meter,

        kwh_credit_available,
        kwh_credit_available_updated_at,
        kwh_tariff,
        balance,
        balance_updated_at,
        meter_type,
        meter_phase,
        power_limit_hps_mode,
        power_limit,
        power_limit_should_be,
        is_on,
        is_on_updated_at,
        should_be_on,
        should_be_on_updated_at,
        is_manual_mode_on,
        is_manual_mode_on_updated_at,
        is_test_mode_on,
        connection_metrics,

        longitude,
        latitude,
        pole:poles(
          id,
          location_geom
        ),
        connection:connections(
          id,
          customer:customers(
            id,
            lives_primarily_in_the_community,
            is_hidden_from_reporting,
            account:accounts(
              full_name
            ),
            grid:grids(
              id
            )
          )
        ),
        wallet:wallets(
          id
        ),
        gateway:dcus(
          id,
          external_reference,
          is_online,
          is_online_updated_at,
          last_online_at
        ),
        last_install_session:last_metering_hardware_install_session_id(
          id,
          import:last_metering_hardware_import_id(
            id,
            status:metering_hardware_import_status
          ),
          commissioning:last_meter_commissioning_id(
            id,
            status:meter_commissioning_status
          )
        ),
        last_encountered_issue:last_encountered_issue_id(
          issue_type,
          issue_status,
          started_at,
          external_reference
        )
      `)
      .eq('id', id)
      .maybeSingle()
      .then(this.handleResponse)
    ;
  },

  getMeterMeta(id) {
    return this.client
      .from('meters')
      .select('id, external_reference, communication_protocol')
      .eq('id', id)
      .maybeSingle()
      .then(this.handleResponse)
    ;
  },

  getCustomer(id) {
    return this.client
      .from('customers')
      .select(`
        id,
        is_hidden_from_reporting,
        longitude,
        latitude,
        account:accounts!inner(
          full_name,
          phone,
          email
        ),
        connections(
          id,
          paid,
          currency,
          requested_meters:connection_requested_meters(
            fee
          ),
          meters(
            id,
            external_reference,
            balance,
            meter_type,
            last_install_session:last_metering_hardware_install_session_id(
              import:last_metering_hardware_import_id(
                operation:metering_hardware_import_operation,
                status:metering_hardware_import_status
              )
            )
          )
        ),
        wallet:wallets(
          id,
          balance
        )
      `)
      .eq('id', id)
      .is('account.deleted_at', null)
      // @TODO :: Check if this works as intended
      .is('connections.deleted_at', null)
      .is('connections.requested_meters.deleted_at', null)
      .is('connections.meters.deleted_at', null)
      .maybeSingle()
      .then(this.handleResponse)
    ;
  },

  getGridInfo(id) {
    return this.client
      .from('grids')
      .select(`
        id,
        name,
        identifier,
        location_geom,
        deployed_at,
        commissioned_at,
        kwp,
        kwh,
        kwh_tariff,
        kwh_tariff_essential_service,
        kwh_tariff_full_service,
        generation_external_site_id,
        generation_external_gateway_id,
        default_hps_connection_fee,
        walkthrough_external_id,
        default_fs_1_phase_connection_fee,
        default_fs_3_phase_connection_fee,
        is_hps_on_threshold_kw,
        is_three_phase_supported,
        is_using_vsat,
        is_using_mobile_network,
        monthly_rental,
        is_hidden_from_reporting,
        kwh_per_battery_module,
        kwh_tariff,
        kwp_tariff,

        feature_access_config,

        telegram_config,
        telegram_response_path_token,
        telegram_response_path_autopilot,
        internal_telegram_group_chat_id,
        internal_telegram_group_thread_id,

        is_energised_notification_enabled,
        is_fs_on_notification_enabled,
        is_metering_hardware_online_notification_enabled,
        is_tariff_change_notification_enabled,
        is_upcoming_fs_control_rule_notification_enabled,
        is_fs_control_rule_change_notification_enabled,
        is_panel_cleaning_notification_enabled,
        is_automatic_meter_install_enabled,
        is_automatic_payout_generation_enabled,
        is_automatic_energy_generation_data_sync_enabled,
        is_automatic_meter_energy_consumption_data_sync_enabled,
        is_dcu_connectivity_tracking_enabled,
        is_router_connectivity_tracking_enabled,

        meter_consumption_issue_threshold_detection_days,
        meter_communication_issue_threshold_detection_days,

        lifeline_connection_kwh_threshold,
        lifeline_connection_days_threshold,

        meter_commissioning_initial_credit_kwh,

        organization:organizations(
          name
        )
      `)
      .eq('id', id)
      .maybeSingle()
      .then(this.handleResponse)
    ;
  },

  async getOrganizationMeta(id) {
    const organization = await supabaseRepo.client
      .from('organizations')
      .select('id, name')
      .eq('id', id)
      .single()
      .then(supabaseRepo.handleResponse)
    ;

    const gridsQuery = supabaseRepo.client
      .from('grids')
      .select('id, name, is_fs_on, is_hps_on')
      .is('deleted_at', null)
      .order('name', { ascending: true })
          ;

    // If the org is NXT, we basically get all grids,
    // otherwise we filter by the organization ID
    if(!isOrgNxtGrid(id)) gridsQuery.eq('organization_id', id);

    const grids = await gridsQuery.then(supabaseRepo.handleResponse);

    return { ...organization, grids };
  },
};
