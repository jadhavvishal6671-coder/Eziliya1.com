import React, { useState, useEffect } from 'react';
import styles from '../../components/au small finance/Ausmallfinanceform.module.css';
import axios from 'axios';
import { useNavigate, useLocation } from 'react-router-dom';
import StageCalculater from '../../components/stage calculater/StageCalculater';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

/** Serialize form values for React Router state; map file fields to data URLs and align report keys. */
function buildReportPayload(data) {
  const out = {};

  // First, copy all original fields (PascalCase from backend)
  for (const [k, v] of Object.entries(data)) {
    if (v != null && v !== '') {
      out[k] = v;
    }
  }

  const copyIf = (from, to) => {
    if (out[from] != null && out[from] !== '') out[to] = out[from];
  };

  // Map PascalCase backend fields to camelCase frontend fields
  const fieldMappings = {
    'ApplicantsNames': 'applicantsName',
    'DateofTechnicalInitiation': 'dateOfTechnicalInitiation',
    'DateofSiteVisit': 'dateOfSiteVisit',
    'DateofReportrelease': 'dateOfReportRelease',
    'ProposalIdApplicationNo': 'proposalIdApplicationNo',
    'TransactionType': 'transactionType',
    'BranchnameID': 'branchNameId',
    'Requestfrom': 'requestFrom',
    'NameofCurrentOwnerSeller': 'nameOfCurrentOwnerSeller',
    'NameofthePersonmetAtasite': 'nameOfPersonMetAtSite',
    'ContactDetailsOfPersonmetAtsite': 'contactDetailsOfPersonMetAtSite',
    'AddressAsperTRF': 'addressAsPerTRF',
    'adressasperLegalDocuments': 'addressAsPerLegalDocuments',
    'AddressasperActualAtsite': 'addressAsPerActualSite',
    'StatusHolding': 'statusHolding',
    'DeleveryAgency': 'deliveryAgency',
    'TypeofProperty': 'typeOfProperty',
    'NameoftheState': 'nameOfState',
    'MainLocality': 'mainLocality',
    'SubLocality': 'subLocality',
    'StreetonwhichPropertyislocated': 'streetOnWhichPropertyIsLocated',
    'NearestLandmark': 'nearestLandmark',
    'Pincode': 'pincode',
    'Occupationstatus': 'occupationStatus',
    'LocalityzoningtypeasperlatestDevelopmentMasterPlan': 'localityZoningType',
    'NameoftheCityTownVillage': 'nameOfCityTownVillage',
    'RoofConstructionType': 'roofConstructionType',
    'TypeofStructure': 'typeOfStructure',
    'NumberofFloorsintheBuilding': 'numberOfFloorsInBuilding',
    'LocatedonfloorNo': 'locatedOnFloorNo',
    'ExternalFinishing': 'externalFinishing',
    'InternalFinishing': 'internalFinishing',
    'TypesofFlooring': 'typesOfFlooring',
    'PresentAgeofBuilding': 'presentAgeOfBuilding',
    'FuturePhysicalLifeofPropertyinyrs': 'futurePhysicalLife',
    'Latitude': 'latitude',
    'Longitude': 'longitude',
    'InfrastructureintheArea': 'infrastructureInArea',
    'AmenitiesintheArea': 'amenitiesInArea',
    'ClassofLocality': 'classOfLocality',
    'TypeOfRoad': 'typeOfRoad',
    'WidthOfRoad': 'widthOfRoad',
    'ElectricficationElectricpole': 'electrification',
    'DistanceFromBusStopKM': 'distanceFromBusStop',
    'DistanceFromRailwayStationKM': 'distanceFromRailwayStation',
    'DistanceFromMainMarketKM': 'distanceFromMainMarket',
    'PropertyfallsunderSeismicZone': 'seismicZone',
    'PropertyfallsunderFloodZone': 'floodZone',
    'PropertyfallsunderCycloneZone': 'cycloneZone',
    'Uploadphotosatelitemap': 'satelliteMap',
    'UploadphotoHall': 'hallPhoto',
    'UploadphotoKichen': 'kitchenPhoto',
    'UploadphotoBedroom': 'bedroomPhoto',
    'UploadphotoOtherroom': 'otherRoomPhoto',
    'UploadphotoOther': 'otherPhoto',
    'UploadphotoExternalPhoto': 'externalPhoto',
    'UploadphotoFrontSIte': 'frontSitePhoto',
    'UploadphotoRoadSIte': 'roadSitePhoto',
    'UploadphotoSelfiWithProperty': 'selfieWithProperty',
    'UploadphotoSelfiWithpersonAtProperty': 'selfieWithPerson'
  };

  // Apply all field mappings
  for (const [from, to] of Object.entries(fieldMappings)) {
    copyIf(from, to);
  }

  // Additional mappings for special cases
  copyIf('RateRangeofinthelocality', 'RateRangeofinthelocality(RSpersq.ft.)');
  copyIf(
    'LocalityzoningtypeasperLatestDevelopmentMasterPlan',
    'Locality/zoning typeasperLatestDevelopmentMasterPlan'
  );

  // Legacy file mappings (keep for backward compatibility)
  const fileToReport = {
    satelliteMap: 'Uploadphotosatelitemap',
    hall: 'UploadphotoHall',
    kitchen: 'UploadphotoKichen',
    bedroom: 'UploadphotoBedroom',
    otherRoom: 'UploadphotoOtherRoom',
    otherPhoto: 'UploadphotoOtherPhoto',
    externalPhoto: 'UploadphotoExternalPhoto',
    frontSite: 'UploadphotoFrontSite',
    roadSite: 'UploadphotoRoadSite',
    selfieWithProperty: 'UploadphotoSelfieWithProperty',
    selfieWithPerson: 'UploadphotoSelfieWithPerson',
    firmBackgroundLogo: 'firmBackgroundLogo',
  };

  // Define photo labels for each field
  const photoLabels = {
    'Uploadphotosatelitemap': 'Satellite Map',
    'UploadphotoHall': 'Hall',
    'UploadphotoKichen': 'Kitchen',
    'UploadphotoBedroom': 'Bedroom',
    'UploadphotoOtherRoom': 'Other Room',
    'UploadphotoOtherPhoto': 'Other Photo',
    'UploadphotoExternalPhoto': 'External Photo',
    'UploadphotoFrontSite': 'Front Site',
    'UploadphotoRoadSite': 'Road Site',
    'UploadphotoSelfieWithProperty': 'Selfie with Property',
    'UploadphotoSelfieWithPerson': 'Selfie with Person'
  };

  // First pass: collect all uploaded photos with their original labels
  const uploadedPhotos = [];
  for (const [from, to] of Object.entries(fileToReport)) {
    if (out[from] != null && out[from] !== '') {
      uploadedPhotos.push({
        from,
        to,
        data: out[from],
        label: photoLabels[to] || to
      });
    }
  }

  // Second pass: fill placeholders in order with photos and labels
  // Define the order of photo placeholders
  const photoPlaceholders = [
    'Uploadphotosatelitemap',
    'UploadphotoHall',
    'UploadphotoKichen',
    'UploadphotoBedroom',
    'UploadphotoOtherRoom',
    'UploadphotoOtherPhoto',
    'UploadphotoExternalPhoto',
    'UploadphotoFrontSite',
    'UploadphotoRoadSite',
    'UploadphotoSelfieWithProperty',
    'UploadphotoSelfieWithPerson'
  ];

  let photoIndex = 0;
  for (const placeholder of photoPlaceholders) {
    if (photoIndex < uploadedPhotos.length) {
      // Assign the next uploaded photo to this placeholder
      out[placeholder] = uploadedPhotos[photoIndex].data;
      // Store the original label for this photo
      out[placeholder + '_label'] = uploadedPhotos[photoIndex].label;
      photoIndex++;
    }
  }

  console.log('=== buildReportPayload Complete ===');
  console.log('Input fields:', Object.keys(data).length);
  console.log('Output fields:', Object.keys(out).length);
  console.log('Sample mapped fields:', {
    applicantsName: out.applicantsName,
    dateOfTechnicalInitiation: out.dateOfTechnicalInitiation,
    proposalIdApplicationNo: out.proposalIdApplicationNo
  });

  return out;
}

export default function IflFinanceForm() {
  const [formData, setFormData] = useState({});
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedFormId, setSavedFormId] = useState(null);
  const [saveMessage, setSaveMessage] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = 12;

  // Page titles for navigation
  const pageConfig = [
    { page: 1, title: 'General Information', section: 'general' },
    { page: 2, title: 'Basic Details', section: 'basic' },
    { page: 3, title: 'Boundaries & Dimensions', section: 'boundaries' },
    { page: 4, title: 'Area & Accommodation', section: 'area' },
    { page: 5, title: 'Building Approvals', section: 'approvals' },
    { page: 6, title: 'Guideline Value', section: 'guideline' },
    { page: 7, title: 'Property Valuation', section: 'valuation' },
    { page: 8, title: 'Construction Details', section: 'construction' },
    { page: 9, title: 'Distress Value & Litigation', section: 'distress' },
    { page: 10, title: 'Remarks/Observations', section: 'remarks' },
    { page: 11, title: 'Declaration', section: 'declaration' },
    { page: 12, title: 'Photo Uploads', section: 'photos' }
  ];

  // Navigation handlers
  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePageClick = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const [showCalculator, setShowCalculator] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Load existing form data if editing
  useEffect(() => {
    const loadFormData = async () => {
      const formId = location.state?.formId;
      if (formId) {
        try {
          const response = await axios.get(`${API_BASE_URL}/ausmall-finance-form/${formId}`);

          console.log('Form load response:', response.data); // Debug log

          if (response.data.success && response.data.data) {
            setSavedFormId(formId);
            const loadedData = response.data.data;
            console.log('Loaded form data from DB:', loadedData); // Debug log

            // Convert PascalCase backend fields to camelCase frontend fields for display
            const backendToFrontendMapping = {
              'BankName': 'bankName',
              'LoanAmount': 'loanAmount',
              'NameofvaluationAgency': 'nameOfvaluationAgency',
              'DateofTechnicalInitiation': 'dateOfTechnicalInitiation',
              'ApplicantsNames': 'applicantsName',
              'DateofSiteVisit': 'dateOfSiteVisit',
              'Requestform': 'requestFrom',
              'DateofReportrelease': 'dateOfReportRelease',
              'ProposalIdApplicationNo': 'proposalIdApplicationNo',
              'TransactionType': 'transactionType',
              'BranchnameID': 'branchNameId',
              'NameofCurrentOwnerSeller': 'currentOwnerSellerName',
              'NameofthePersonmetAtasite': 'personMetAtSiteName',
              'ContactDetailsOfPersonmetAtsite': 'contactNoForPersonMet',
              'AddressAsperTRF': 'addressAsPerTRF',
              'adressasperLegalDocuments': 'addressAsPerLegalDocuments',
              'AddressasperActualAtsite': 'addressAsPerActualSite',
              'StatusHolding': 'statusHolding',
              'DeleveryAgency': 'deliveryAgency',
              'TypeofProperty': 'typeOfProperty',
              'NameoftheState': 'nameOfState',
              'MainLocality': 'mainLocality',
              'SubLocality': 'subLocality',
              'StreetonwhichPropertyislocated': 'streetOnWhichPropertyIsLocated',
              'NearestLandmark': 'nearestLandmark',
              'Pincode': 'pincode',
              'Occupationstatus': 'occupationStatus',
              'LocalityzoningtypeasperlatestDevelopmentMasterPlan': 'localityZoningType',
              'NameoftheCityTownVillage': 'nameOfCityTownVillage',
              'RoofConstructionType': 'roofConstructionType',
              'TypeofStructure': 'typeOfStructure',
              'NumberofFloorsintheBuilding': 'numberOfFloorsInBuilding',
              'LocatedonfloorNo': 'locatedOnFloorNo',
              'ExternalFinishing': 'externalFinishing',
              'InternalFinishing': 'internalFinishing',
              'TypesofFlooring': 'typesOfFlooring',
              'PresentAgeofBuilding': 'presentAgeOfBuilding',
              'FuturePhysicalLifeofPropertyinyrs': 'futurePhysicalLife',
              'Latitude': 'latitude',
              'Longitude': 'longitude',
              'InfrastructureintheArea': 'infrastructureInArea',
              'AmenitiesintheArea': 'amenitiesInArea',
              'ClassofLocality': 'classOfLocality',
              'TypeOfRoad': 'typeOfRoad',
              'WidthOfRoad': 'widthOfRoad',
              'ElectricficationElectricpole': 'electrification',
              'DistanceFromBusStopKM': 'distanceFromBusStop',
              'DistanceFromRailwayStationKM': 'distanceFromRailwayStation',
              'DistanceFromMainMarketKM': 'distanceFromMainMarket',
              'PropertyfallsunderSeismicZone': 'seismicZone',
              'PropertyfallsunderFloodZone': 'floodZone',
              'PropertyfallsunderCycloneZone': 'cycloneZone',
              'Uploadphotosatelitemap': 'satelliteMap',
              'UploadphotoHall': 'hall',
              'UploadphotoKichen': 'kitchen',
              'UploadphotoBedroom': 'bedroom',
              'UploadphotoOtherroom': 'otherRoom',
              'UploadphotoOther': 'otherPhoto',
              'UploadphotoExternalPhoto': 'externalPhoto',
              'UploadphotoFrontSIte': 'frontSite',
              'UploadphotoRoadSIte': 'roadSite',
              'UploadphotoSelfiWithProperty': 'selfieWithProperty',
              'UploadphotoSelfiWithpersonAtProperty': 'selfieWithPerson'
            };

            const convertedData = {};

            // Convert backend fields to frontend fields
            for (const [backendKey, frontendKey] of Object.entries(backendToFrontendMapping)) {
              if (loadedData[backendKey] !== undefined && loadedData[backendKey] !== null && loadedData[backendKey] !== '') {
                convertedData[frontendKey] = loadedData[backendKey];
              }
            }

            // Also keep original PascalCase fields for compatibility
            for (const [key, value] of Object.entries(loadedData)) {
              if (!backendToFrontendMapping[key] && value !== undefined && value !== null && value !== '') {
                convertedData[key] = value;
              }
            }

            console.log('Converted data for frontend:', convertedData);
            console.log('Photo fields loaded:', {
              satelliteMap: convertedData.satelliteMap ? 'YES' : 'NO',
              hall: convertedData.hall ? 'YES' : 'NO',
              kitchen: convertedData.kitchen ? 'YES' : 'NO'
            });

            setFormData(convertedData);
          } else {
            console.error('Invalid response structure:', response.data);
            alert('Failed to load form data: Invalid response format');
          }
        } catch (error) {
          console.error('Error loading form:', error);
          console.error('Error details:', error.response?.data);
          alert(`Failed to load form data: ${error.response?.data?.message || error.message}`);
        }
      }
    };
    loadFormData();
  }, [location.state]);

  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target;
    console.log(`Field changed: ${name} = ${value}`); // Debug log

    // Handle file inputs
    if (type === 'file' && files && files[0]) {
      const file = files[0];
      setFormData((prev) => ({ ...prev, [name]: file }));
      return;
    }

    if (type === 'checkbox') {
      setFormData((prev) => ({ ...prev, [name]: checked }));
      return;
    }

    // Update form data and calculate dependent fields
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };

      // Auto-calculate TotalValue when SBUA or AdoptedRate changes
      if (name === 'SBUA' || name === 'AdoptedRate') {
        const sbua = parseFloat(name === 'SBUA' ? value : prev.SBUA) || 0;
        const adoptedRate = parseFloat(name === 'AdoptedRate' ? value : prev.AdoptedRate) || 0;

        console.log('Auto-calc triggered:', { name, value, sbua, adoptedRate }); // Debug

        // Calculate: SBUA × Adopted Rate = Total Value
        const totalValue = sbua * adoptedRate;

        console.log('Calculated TotalValue:', totalValue); // Debug

        // Only update if both values are present
        if (sbua > 0 && adoptedRate > 0) {
          updated.TotalValue = totalValue.toFixed(2);
          console.log('Updated TotalValue:', updated.TotalValue); // Debug
        } else if (sbua === 0 || adoptedRate === 0) {
          updated.TotalValue = '0';
        }

        // Also recalculate TotalFairMarketValue (for Flat/Shop/Office) when SBUA or AdoptedRate changes
        const additionalsCost = parseFloat(prev.AdditionalsCost) || 0;
        const newTotalValue = parseFloat(updated.TotalValue) || 0;

        // Calculate: (SBUA × Adopted Rate) + Additional Cost = Total Fair Market Value
        const totalFairMarketValue = newTotalValue + additionalsCost;

        if (newTotalValue > 0 || additionalsCost > 0) {
          updated.TotalFairMarketValue = totalFairMarketValue.toFixed(2);
        } else {
          updated.TotalFairMarketValue = '0';
        }
      }

      // Auto-calculate TotalFairMarketValue (for Flat/Shop/Office) when TotalValue or AdditionalsCost changes
      if (name === 'TotalValue' || name === 'AdditionalsCost') {
        const totalValue = parseFloat(name === 'TotalValue' ? value : prev.TotalValue) || 0;
        const additionalsCost = parseFloat(name === 'AdditionalsCost' ? value : prev.AdditionalsCost) || 0;

        console.log('TotalValue + AdditionalsCost calculation:', {
          name,
          value,
          totalValue,
          additionalsCost
        }); // Debug

        // Calculate: Total Value + Additional Cost = Total Fair Market Value (for Flat/Shop/Office)
        const totalFairMarketValue = totalValue + additionalsCost;

        console.log('Calculated TotalFairMarketValue:', totalFairMarketValue); // Debug

        if (totalValue > 0 || additionalsCost > 0) {
          updated.TotalFairMarketValue = totalFairMarketValue.toFixed(2);

          console.log('Updated values:', {
            TotalFairMarketValue: updated.TotalFairMarketValue
          }); // Debug
        } else {
          updated.TotalFairMarketValue = '0';
        }
      }

      // Auto-calculate TotalLandValue when LandPlotArea, RecommendedRate, or SpecialAmenities changes
      if (name === 'LandPlotArea' || name === 'RecommendedRate' || name === 'SpecialAmenities') {
        const landPlotArea = parseFloat(name === 'LandPlotArea' ? value : prev.LandPlotArea) || 0;
        const recommendedRate = parseFloat(name === 'RecommendedRate' ? value : prev.RecommendedRate) || 0;
        const specialAmenities = parseFloat(name === 'SpecialAmenities' ? value : prev.SpecialAmenities) || 0;

        // Calculate: (Land Area × Recommended Rate)  = Total Land Value
        const totalLandValue = (landPlotArea * recommendedRate) + specialAmenities;

        if (landPlotArea > 0 || recommendedRate > 0 || specialAmenities > 0) {
          updated.TotalLandValue = totalLandValue.toFixed(2);
        } else {
          updated.TotalLandValue = '0';
        }
      }

      // Auto-calculate Totalvalue when AdoptableBuiltUpArea or ConstructionCost changes
      if (name === 'AdoptableBuiltUpArea' || name === 'ConstructionCost') {
        const adoptableBuiltUpArea = parseFloat(name === 'AdoptableBuiltUpArea' ? value : prev.AdoptableBuiltUpArea) || 0;
        const constructionCost = parseFloat(name === 'ConstructionCost' ? value : prev.ConstructionCost) || 0;

        // Calculate: Adoptable Built-up Area × Construction Cost = Total Construction Value
        const totalConstructionValue = adoptableBuiltUpArea * constructionCost;

        if (adoptableBuiltUpArea > 0 || constructionCost > 0) {
          updated.Totalvalue = totalConstructionValue.toFixed(2);
        } else {
          updated.Totalvalue = '0';
        }
      }

      // Auto-calculate TotalFairMarketValues (for Independent House/Bungalow) when Totalvalue, TotalLandValue, or AdditionalCosts changes
      if (name === 'Totalvalue' || name === 'TotalLandValue' || name === 'AdditionalCosts') {
        const totalConstructionValue = parseFloat(name === 'Totalvalue' ? value : prev.Totalvalue) || 0;
        const totalLandValue = parseFloat(name === 'TotalLandValue' ? value : prev.TotalLandValue) || 0;
        const additionalCosts = parseFloat(name === 'AdditionalCosts' ? value : prev.AdditionalCosts) || 0;

        // Calculate: Total Land Value + Total Construction Value + Additional Amenities Cost = Total Fair Market Value (for Independent House/Bungalow)
        const totalFairMarketValueHouse = totalLandValue + totalConstructionValue + additionalCosts;

        if (totalConstructionValue > 0 || totalLandValue > 0 || additionalCosts > 0) {
          updated.TotalFairMarketValues = totalFairMarketValueHouse.toFixed(2);
        } else {
          updated.TotalFairMarketValues = '0';
        }
      }

      return updated;
    });
  };

  const handleImageChange = (fieldName, e) => {
    const file = e.target.files[0];
    if (file) {
      // Convert file to base64 data URL
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          [fieldName]: reader.result // Store base64 data URL
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveDraft = async () => {
    setIsSaving(true);
    setSaveMessage('');
    try {

      // Convert camelCase frontend fields to PascalCase backend fields
      const convertedData = {};

      // Field name mapping from frontend (camelCase) to backend (PascalCase)
      const fieldMapping = {
        'bankName': 'BankName',
        'loanAmount': 'LoanAmount',
        'nameOfvaluationAgency': 'NameofvaluationAgency',
        'dateOfTechnicalInitiation': 'DateofTechnicalInitiation',
        'applicantsName': 'ApplicantsNames',
        'dateOfSiteVisit': 'DateofSiteVisit',
        'requestFrom': 'Requestform',
        'dateOfReportRelease': 'DateofReportrelease',
        'proposalIdApplicationNo': 'ProposalIdApplicationNo',
        'transactionType': 'TransactionType',
        'branchNameId': 'BranchnameID',
        'requestedFrom': 'Requestfrom',
        'currentOwnerSellerName': 'NameofCurrentOwnerSeller',
        'personMetAtSiteName': 'NameofthePersonmetAtasite',
        'contactNoForPersonMet': 'ContactDetailsOfPersonmetAtsite',
        'addressAsPerTRF': 'AddressAsperTRF',
        'addressAsPerLegalDocuments': 'adressasperLegalDocuments',
        'addressAsPerActualSite': 'AddressasperActualAtsite',
        'statusHolding': 'StatusHolding',
        'deliveryAgency': 'DeleveryAgency',
        'typeOfProperty': 'TypeofProperty',
        'nameOfState': 'NameoftheState',
        'mainLocality': 'MainLocality',
        'subLocality': 'SubLocality',
        'streetOnWhichPropertyIsLocated': 'StreetonwhichPropertyislocated',
        'nearestLandmark': 'NearestLandmark',
        'pincode': 'Pincode',
        'occupationStatus': 'Occupationstatus',
        'localityZoningType': 'LocalityzoningtypeasperlatestDevelopmentMasterPlan',
        'propertyUsage': 'propertyUsage',
        'propertyIdentified': 'propertyidentified',
        'propertyDemarcatedSeparately': 'propertyDemarcatedSeperatly',
        'propertyIdentifiedThrough': 'propertyidentifiedThrough',
        'nameOfCityTownVillage': 'NameoftheCityTownVillage',
        'roofConstructionType': 'RoofConstructionType',
        'typeOfStructure': 'TypeofStructure',
        'numberOfFloorsInBuilding': 'NumberofFloorsintheBuilding',
        'locatedOnFloorNo': 'LocatedonfloorNo',
        'externalFinishing': 'ExternalFinishing',
        'internalFinishing': 'InternalFinishing',
        'typesOfFlooring': 'TypesofFlooring',
        'presentAgeOfBuilding': 'PresentAgeofBuilding',
        'futurePhysicalLife': 'FuturePhysicalLifeofPropertyinyrs',
        'latitude': 'Latitude',
        'longitude': 'Longitude',
        'infrastructureInArea': 'InfrastructureintheArea',
        'amenitiesInArea': 'AmenitiesintheArea',
        'classOfLocality': 'ClassofLocality',
        'typeOfRoad': 'TypeOfRoad',
        'widthOfRoad': 'WidthOfRoad',
        'electrification': 'ElectricficationElectricpole',
        'distanceFromBusStop': 'DistanceFromBusStopKM',
        'distanceFromRailwayStation': 'DistanceFromRailwayStationKM',
        'distanceFromMainMarket': 'DistanceFromMainMarketKM',
        'seismicZone': 'PropertyfallsunderSeismicZone',
        'floodZone': 'PropertyfallsunderFloodZone',
        'cycloneZone': 'PropertyfallsunderCycloneZone',
        'satelliteMap': 'Uploadphotosatelitemap',
        'hall': 'UploadphotoHall',
        'kitchen': 'UploadphotoKichen',
        'bedroom': 'UploadphotoBedroom',
        'otherRoom': 'UploadphotoOtherroom',
        'otherPhoto': 'UploadphotoOther',
        'externalPhoto': 'UploadphotoExternalPhoto',
        'frontSite': 'UploadphotoFrontSIte',
        'roadSite': 'UploadphotoRoadSIte',
        'selfieWithProperty': 'UploadphotoSelfiWithProperty',
        'selfieWithPerson': 'UploadphotoSelfiWithpersonAtProperty'
      };

      // Convert all fields
      for (const [frontendKey, backendKey] of Object.entries(fieldMapping)) {
        if (formData[frontendKey] !== undefined && formData[frontendKey] !== null && formData[frontendKey] !== '') {
          convertedData[backendKey] = formData[frontendKey];
        }
      }

      // Also include any fields that are already in PascalCase (from loaded data)
      for (const [key, value] of Object.entries(formData)) {
        if (!fieldMapping[key] && value !== undefined && value !== null && value !== '') {
          convertedData[key] = value;
        }
      }

      // Send all form data directly (model expects flat structure)
      const payload = {
        ...convertedData,
        status: 'draft'
      };

      console.log('=== SAVE DRAFT DEBUG ===');
      console.log('Form Data being saved:', formData);
      console.log('Converted payload being sent:', payload);
      console.log('Number of fields:', Object.keys(payload).length);

      let response;
      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json'
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      if (savedFormId) {
        // Update existing draft
        response = await axios.put(
          `${API_BASE_URL}/ausmall-finance-form/${savedFormId}`,
          payload,
          { headers }
        );
        console.log('Update response:', response.data);
        setSaveMessage('Draft updated successfully!');
        alert('Draft updated successfully!');
      } else {
        // Create new draft
        response = await axios.post(
          `${API_BASE_URL}/ausmall-finance-form/create`,
          payload,
          { headers }
        );
        console.log('Create response:', response.data);
        setSavedFormId(response.data.data._id);
        setSaveMessage('Draft saved successfully! You can continue editing or submit when ready.');
        alert('Draft saved successfully! You can continue editing or submit when ready.');
      }

      // DO NOT navigate - stay on the form page so user can continue editing
    } catch (error) {
      console.error('Error saving draft:', error);
      console.error('Error details:', error.response?.data);
      alert(`Failed to save draft: ${error.response?.data?.message || error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsUploading(true);

    console.log('=== FORM SUBMISSION STARTED ===');
    console.log('Current formData:', formData);
    console.log('Number of fields:', Object.keys(formData).length);

    try {
      // Convert camelCase frontend fields to PascalCase backend fields
      const convertedData = {};

      // Field name mapping from frontend (camelCase) to backend (PascalCase)
      const fieldMapping = {
        'bankName': 'BankName',
        'loanAmount': 'LoanAmount',
        'nameOfvaluationAgency': 'NameofvaluationAgency',
        'dateOfTechnicalInitiation': 'DateofTechnicalInitiation',
        'applicantsName': 'ApplicantsNames',
        'dateOfSiteVisit': 'DateofSiteVisit',
        'requestFrom': 'Requestform',
        'dateOfReportRelease': 'DateofReportrelease',
        'proposalIdApplicationNo': 'ProposalIdApplicationNo',
        'transactionType': 'TransactionType',
        'branchNameId': 'BranchnameID',
        'requestedFrom': 'Requestfrom',
        'currentOwnerSellerName': 'NameofCurrentOwnerSeller',
        'personMetAtSiteName': 'NameofthePersonmetAtasite',
        'contactNoForPersonMet': 'ContactDetailsOfPersonmetAtsite',
        'addressAsPerTRF': 'AddressAsperTRF',
        'addressAsPerLegalDocuments': 'adressasperLegalDocuments',
        'addressAsPerActualSite': 'AddressasperActualAtsite',
        'statusHolding': 'StatusHolding',
        'deliveryAgency': 'DeleveryAgency',
        'typeOfProperty': 'TypeofProperty',
        'nameOfState': 'NameoftheState',
        'mainLocality': 'MainLocality',
        'subLocality': 'SubLocality',
        'streetOnWhichPropertyIsLocated': 'StreetonwhichPropertyislocated',
        'nearestLandmark': 'NearestLandmark',
        'pincode': 'Pincode',
        'occupationStatus': 'Occupationstatus',
        'localityZoningType': 'LocalityzoningtypeasperlatestDevelopmentMasterPlan',
        'propertyUsage': 'propertyUsage',
        'propertyIdentified': 'propertyidentified',
        'propertyDemarcatedSeparately': 'propertyDemarcatedSeperatly',
        'propertyIdentifiedThrough': 'propertyidentifiedThrough',
        'nameOfCityTownVillage': 'NameoftheCityTownVillage',
        'roofConstructionType': 'RoofConstructionType',
        'typeOfStructure': 'TypeofStructure',
        'numberOfFloorsInBuilding': 'NumberofFloorsintheBuilding',
        'locatedOnFloorNo': 'LocatedonfloorNo',
        'externalFinishing': 'ExternalFinishing',
        'internalFinishing': 'InternalFinishing',
        'typesOfFlooring': 'TypesofFlooring',
        'presentAgeOfBuilding': 'PresentAgeofBuilding',
        'futurePhysicalLife': 'FuturePhysicalLifeofPropertyinyrs',
        'latitude': 'Latitude',
        'longitude': 'Longitude',
        'infrastructureInArea': 'InfrastructureintheArea',
        'amenitiesInArea': 'AmenitiesintheArea',
        'classOfLocality': 'ClassofLocality',
        'typeOfRoad': 'TypeOfRoad',
        'widthOfRoad': 'WidthOfRoad',
        'electrification': 'ElectricficationElectricpole',
        'distanceFromBusStop': 'DistanceFromBusStopKM',
        'distanceFromRailwayStation': 'DistanceFromRailwayStationKM',
        'distanceFromMainMarket': 'DistanceFromMainMarketKM',
        'seismicZone': 'PropertyfallsunderSeismicZone',
        'floodZone': 'PropertyfallsunderFloodZone',
        'cycloneZone': 'PropertyfallsunderCycloneZone',
        'satelliteMap': 'Uploadphotosatelitemap',
        'hall': 'UploadphotoHall',
        'kitchen': 'UploadphotoKichen',
        'bedroom': 'UploadphotoBedroom',
        'otherRoom': 'UploadphotoOtherroom',
        'otherPhoto': 'UploadphotoOther',
        'externalPhoto': 'UploadphotoExternalPhoto',
        'frontSite': 'UploadphotoFrontSIte',
        'roadSite': 'UploadphotoRoadSIte',
        'selfieWithProperty': 'UploadphotoSelfiWithProperty',
        'selfieWithPerson': 'UploadphotoSelfiWithpersonAtProperty'
      };

      // Convert all fields
      for (const [frontendKey, backendKey] of Object.entries(fieldMapping)) {
        if (formData[frontendKey] !== undefined && formData[frontendKey] !== null && formData[frontendKey] !== '') {
          convertedData[backendKey] = formData[frontendKey];
        }
      }

      // Also include any fields that are already in PascalCase (from loaded data)
      for (const [key, value] of Object.entries(formData)) {
        if (!fieldMapping[key] && value !== undefined && value !== null && value !== '') {
          convertedData[key] = value;
        }
      }

      // Update status to submitted and save to backend
      const payload = {
        ...convertedData,
        status: 'submitted'
      };

      console.log('Submitting form with status=submitted to backend...');

      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json'
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      let response;
      if (savedFormId) {
        // Update existing form with submitted status
        response = await axios.put(
          `${API_BASE_URL}/ausmall-finance-form/${savedFormId}`,
          payload,
          { headers }
        );
        console.log('Form updated with submitted status:', response.data);
      } else {
        // Create new form with submitted status
        response = await axios.post(
          `${API_BASE_URL}/ausmall-finance-form/create`,
          payload,
          { headers }
        );
        console.log('Form created with submitted status:', response.data);
        setSavedFormId(response.data.data._id);
      }

      // Build report payload for final report page
      const reportPayload = buildReportPayload(formData);

      console.log('Form data prepared for final report');
      console.log('Navigating to final report...');

      // Show success notification
      alert('Form submitted successfully! Redirecting to final report...');

      // Determine which final report to navigate to based on current path
      let reportRoute = '/Jana-report'; // default
      const currentPath = location.pathname;

      if (currentPath.includes('Sundaram')) {
        reportRoute = '/Sundaram-report';
      } else if (currentPath.includes('Cholamandalam')) {
        reportRoute = '/Cholamandalam-report';
      } else if (currentPath.includes('Godrejcapital')) {
        reportRoute = '/Godrejcapital-report';
      } else if (currentPath.includes('LandTfinance')) {
        reportRoute = '/LandTfinance-report';
      } else if (currentPath.includes('UgroCapital')) {
        reportRoute = '/UgroCapital-report';
      } else if (currentPath.includes('Nido')) {
        reportRoute = '/Nido-report';
      } else if (currentPath.includes('Idfc')) {
        reportRoute = '/Idfc-report';
      } else if (currentPath.includes('YesBank')) {
        reportRoute = '/YesBank-report';
      } else if (currentPath.includes('JalgaonBank')) {
        reportRoute = '/JalgaonBank-report';
      } else if (currentPath.includes('MotilalOswalBank')) {
        reportRoute = '/MotilalOswalBank-report';
      } else if (currentPath.includes('StarHousing')) {
        reportRoute = '/StarHousing-report';
      } else if (currentPath.includes('CapitalIndia')) {
        reportRoute = '/CapitalIndia-report';
      } else if (currentPath.includes('SvatantraHousingFinanceCorporation')) {
        reportRoute = '/SvatantraHousingFinanceCorporation-report';
      } else if (currentPath.includes('CreditSaisitionIndia')) {
        reportRoute = '/CreditSaisitionIndia-report';
      } else if (currentPath.includes('IflFinance')) {
        reportRoute = '/IflFinance-report';
      } else if (currentPath.includes('LaxmiIndiaFinance')) {
        reportRoute = '/LaxmiIndiaFinance-report';
      } else if (currentPath.includes('PeopleHomeFinance')) {
        reportRoute = '/PeopleHomeFinance-report';
      } else if (currentPath.includes('SitaraHousingFinance')) {
        reportRoute = '/SitaraHousingFinance-report';
      } else if (currentPath.includes('Smfg')) {
        reportRoute = '/Smfg-report';
      } else if (currentPath.includes('UnnatiFinserv')) {
        reportRoute = '/UnnatiFinserv-report';
      } else if (currentPath.includes('WesternCapital')) {
        reportRoute = '/WesternCapital-report';
      } else if (currentPath.includes('Jana')) {
        reportRoute = '/Jana-report';
      } else if (currentPath.includes('ausmallfinance')) {
        reportRoute = '/ausmallfinance-report';
      }

      console.log('Navigating to:', reportRoute);

      // Navigate to appropriate final report with formData
      navigate(reportRoute, {
        state: {
          formData: reportPayload
        }
      });

    } catch (error) {
      console.error('Error submitting form:', error);
      console.error('Error details:', error.response?.data);
      alert(`Failed to submit form: ${error.response?.data?.message || error.message}`);
    } finally {
      setIsUploading(false);
    }
  };



  return (
    <div className={styles.container}>
      {/* Quick Access Navbar */}
      <nav className={styles.quickAccessNav}>
        <h3 className={styles.navTitle}>Quick Access Tools</h3>
        <div className={styles.quickAccessButtons}>
          <a
            href="https://mail.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.quickAccessBtn} ${styles.gmail}`}
            title="Open Gmail"
          >
            <span className={styles.btnIcon}>✉</span>
            <span>Gmail</span>
          </a>
          <a
            href="https://web.whatsapp.com"
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.quickAccessBtn} ${styles.whatsapp}`}
            title="Open WhatsApp"
          >
            <span className={styles.btnIcon}>💬</span>
            <span>WhatsApp</span>
          </a>
          <a
            href="https://www.google.com/maps"
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.quickAccessBtn} ${styles.maps}`}
            title="Open Google Maps"
          >
            <span className={styles.btnIcon}>📍</span>
            <span>Maps</span>
          </a>
          <a
            href="https://chat.openai.com"
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.quickAccessBtn} ${styles.chatgpt}`}
            title="Open ChatGPT"
          >
            <span className={styles.btnIcon}>🤖</span>
            <span>ChatGPT</span>
          </a>
          <a
            href="https://eASR.igrmaharashtra.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.quickAccessBtn} ${styles.esar}`}
            title="Maharashtra eSAR Rates"
          >
            <span className={styles.btnIcon}>₹</span>
            <span>eSAR Rates</span>
          </a>
          <a
            href="https://maharera.maharashtra.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.quickAccessBtn} ${styles.maharera}`}
            title="MahaRERA Search Project"
          >
            <span className={styles.btnIcon}>🏗</span>
            <span>MahaRERA</span>
          </a>
          <button
            type="button"
            onClick={() => setShowCalculator(!showCalculator)}
            className={`${styles.quickAccessBtn} ${styles.calculator}`}
            title="Stage Calculator"
          >
            <span className={styles.btnIcon}>🧮</span>
            <span>Stage Calculator</span>
          </button>
        </div>
      </nav>

      {/* Stage Calculator Modal */}
      {showCalculator && (
        <div className={styles.calculatorModal}>
          <div className={styles.calculatorModalContent}>
            <button
              className={styles.closeCalculator}
              onClick={() => setShowCalculator(false)}
              type="button"
            >
              ✕
            </button>
            <StageCalculater />
          </div>
        </div>
      )}
      {/* Progress Bar */}
      <div className={styles.progressContainer}>
        <div className={styles.progressBar}>
          <div
            className={styles.progressBarFill}
            style={{ width: `${((currentPage - 1) / (totalPages - 1)) * 100}%` }}
          />
          {pageConfig.map((config) => (
            <div
              key={config.page}
              className={`${styles.progressStep} ${currentPage === config.page ? styles.active : ''
                } ${currentPage > config.page ? styles.completed : ''}`}
              onClick={() => handlePageClick(config.page)}
            >
              <div className={styles.stepCircle}>
                {currentPage > config.page ? '' : config.page}
              </div>
              <span className={styles.stepLabel}>{config.title}</span>
            </div>
          ))}
        </div>
      </div>




      <form className={styles.form} onSubmit={handleSubmit}>

        <h2 className={styles.pageTitle}>TECHNICAL VALUVATION REPORT</h2>

        {/* Page Content Wrapper */}
        <div className={styles.pageContent}>
          <h3 className={styles.pageTitle}>{pageConfig[currentPage - 1].title}</h3>

          {/* PAGE 1: General Information */}
          {currentPage === 1 && (
            <>
              <label htmlFor="bankName">Bank Name :</label><br />
              <input
                list="BankNameList"
                name="bankName"
                id="bankName"
                className={styles.input}
                value={formData.bankName || formData.BankName || ""}
                onChange={handleChange}
              />
              <datalist id="BankNameList">
                <option value="AU Small Finance Bank">AU Small Finance Bank</option>
                <option value="HDFC Bank">HDFC Bank</option>
                <option value="ICICI Bank">ICICI Bank</option>
                <option value="State Bank of India">State Bank of India</option>
                <option value="Axis Bank">Axis Bank</option>
                <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                <option value="Yes Bank">Yes Bank</option>
                <option value="IDFC First Bank">IDFC First Bank</option>
                <option value="Other">Other</option>
              </datalist><br />

              <label htmlFor="loanAmount">Loan Amount (₹) :</label><br />
              <input
                type="number"
                name="loanAmount"
                id="loanAmount"
                className={styles.input}
                value={formData.loanAmount || formData.LoanAmount || ""}
                onChange={handleChange}
                placeholder="Enter loan amount"
              /><br />

              <div>
                <lable>Executive Summary</lable>

                <div>
                  <label htmlFor="dateOfReportRelease">Date of Report release :</label><br />
                  <input
                    type="text"
                    name="dateOfReportRelease"
                    id="dateOfReportRelease"
                    className={styles.input}
                    value={formData.dateOfReportRelease || formData.DateOfReportRelease || ""}
                    onChange={handleChange}
                  /><br />
                </div>

                <div>
                  <label htmlFor="branchNameId">Branch name/ID :</label><br />
                  <input
                    type="text"
                    name="branchNameId"
                    id="branchNameId"
                    className={styles.input}
                    value={formData.branchNameId || formData.BranchNameId || ""}
                    onChange={handleChange}
                  /><br />
                </div>

                <div>
                  <label htmlFor="proposalIdApplicationNo">Application No :</label><br />
                  <input
                    type="text"
                    name="proposalIdApplicationNo"
                    id="proposalIdApplicationNo"
                    className={styles.input}
                    value={formData.proposalIdApplicationNo || formData.ProposalIdApplicationNo || ""}
                    onChange={handleChange}
                  /><br />
                </div>

                <div>
                  <label htmlFor="applicantsName">Applicant :</label><br />
                  <input
                    type="text"
                    name="applicantsName"
                    id="applicantsName"
                    className={styles.input}
                    value={formData.applicantsName || formData.ApplicantsName || ""}
                    onChange={handleChange}
                  /><br />
                </div>
              </div>

              <div>
                <lable>Property Details</lable>

                <div>
                  <label htmlFor="PropertyDemarcatedSeparatly">Is the Property demarcated? :</label><br />
                  <input
                    list="PropertyDemarcatedSeparatlyList"
                    name="PropertyDemarcatedSeparatly"
                    id="PropertyDemarcatedSeparatly"
                    className={styles.input}
                    value={formData.propertyDemarcatedSeparatly || formData.PropertyDemarcatedSeparatly || ""}
                    onChange={handleChange}
                  />
                  <datalist id="PropertyDemarcatedSeparatlyList">
                    <option value="Yes" />
                    <option value="No" />
                  </datalist><br />
                </div>

                <div>
                  <label htmlFor="addressAsPerActualSite">Address as per actual at site :</label><br />
                  <input
                    type="text"
                    name="addressAsPerActualSite"
                    id="addressAsPerActualSite"
                    className={styles.input}
                    value={formData.addressAsPerActualSite || formData.AddressAsPerActualSite || ""}
                    onChange={handleChange}
                  /><br />
                </div>

                <div>
                  <label htmlFor="BoundariesMatching">Boundaries Match with Site investigation? :</label><br />
                  <input
                    list="BoundariesMatchingList"
                    type="text"
                    name="BoundariesMatching"
                    id="BoundariesMatching"
                    className={styles.input}
                    value={formData.boundariesMatching || formData.BoundariesMatching || ""}
                    onChange={handleChange}
                  />
                  <datalist id="BoundariesMatchingList">
                    <option value="Yes" />
                    <option value="No" />
                  </datalist><br />
                </div>

                <div>
                  <label htmlFor="dateOfSiteVisit">Date of Site Visit :</label><br />
                  <input
                    type="text"
                    name="dateOfSiteVisit"
                    id="dateOfSiteVisit"
                    className={styles.input}
                    value={formData.dateOfSiteVisit || formData.DateOfSiteVisit || ""}
                    onChange={handleChange}
                  /><br />
                </div>
              </div>

              {/* Valuation Details Section */}
              <div>
                <div>
                  <label htmlFor="RecommendedRate">Land rate considered for valuation :</label><br />
                  <input
                    type="text"
                    name="RecommendedRate"
                    id="RecommendedRate"
                    className={styles.input}
                    value={formData.recommendedRate || formData.RecommendedRate || ""}
                    onChange={handleChange}
                  /><br />
                </div>

                <div>
                  <label htmlFor="LandPlotArea">Land area considered for valuation :</label><br />
                  <input
                    type="text"
                    name="LandPlotArea"
                    id="LandPlotArea"
                    className={styles.input}
                    value={formData.landPlotArea || formData.LandPlotArea || ""}
                    onChange={handleChange}
                  /><br />
                </div>

                <div>
                  <label htmlFor="TotalLandValue">Total Land Value (in Rs) :</label><br />
                  <input
                    type="text"
                    name="TotalLandValue"
                    id="TotalLandValue"
                    className={styles.input}
                    value={formData.totalLandValue || formData.TotalLandValue || ""}
                    onChange={handleChange}
                  /><br />
                </div>

                <div>
                  <label htmlFor="AdoptableBuiltUpArea">Built-up area considered for valuation :</label><br />
                  <input
                    type="text"
                    name="AdoptableBuiltUpArea"
                    id="AdoptableBuiltUpArea"
                    className={styles.input}
                    value={formData.adoptableBuiltUpArea || formData.AdoptableBuiltUpArea || ""}
                    onChange={handleChange}
                  /><br />
                </div>

                <div>
                  <label htmlFor="ConstructionCost">Construction Cost (per sq.ft) :</label><br />
                  <input
                    type="text"
                    name="ConstructionCost"
                    id="ConstructionCost"
                    className={styles.input}
                    value={formData.constructionCost || formData.ConstructionCost || ""}
                    onChange={handleChange}
                  /><br />
                </div>

                <div>
                  <label htmlFor="amenitiesUnderConstruction">Amenities :</label><br />
                  <input
                    type="text"
                    name="amenitiesUnderConstruction"
                    id="amenitiesUnderConstruction"
                    className={styles.input}
                    value={formData.amenitiesUnderConstruction || formData.AmenitiesUnderConstruction || ""}
                    onChange={handleChange}
                  /><br />
                </div>

                <div>
                  <label htmlFor="TotalFairMarketValues">Total fair market value of Land & Building :</label><br />
                  <input
                    type="text"
                    name="TotalFairMarketValues"
                    id="TotalFairMarketValues"
                    className={styles.input}
                    value={formData.totalFairMarketValues || formData.TotalFairMarketValues || ""}
                    onChange={handleChange}
                  /><br />
                </div>
              </div>
            </>
          )}

          {/* PAGE 2: Basic Details */}
          {currentPage === 2 && (
            <>
              <div>
                <label htmlFor="iflFileRefNo">File Ref NO. / LAN No. - :</label><br />
                <input
                  type="text"
                  name="iflFileRefNo"
                  id="iflFileRefNo"
                  className={styles.input}
                  value={formData.iflFileRefNo || formData.IflFileRefNo || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="iflDateOfReportRelease">Date of Report release :</label><br />
                <input
                  type="text"
                  name="iflDateOfReportRelease"
                  id="iflDateOfReportRelease"
                  className={styles.input}
                  value={formData.iflDateOfReportRelease || formData.IflDateOfReportRelease || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="verificationTypeName">Verification Type :</label><br />
                <input
                  type="text"
                  name="verificationTypeName"
                  id="verificationTypeName"
                  className={styles.input}
                  value={formData.verificationTypeName || formData.VerificationTypeName || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="nameOfvaluationAgency">Valuer Name, Contact Details, Email ID :</label><br />
                <input
                  list="NameValuationAgency"
                  name="nameOfvaluationAgency"
                  id="nameOfvaluationAgency"
                  className={styles.input}
                  value={formData.nameOfvaluationAgency || formData.NameOfvaluationAgency || ""}
                  onChange={handleChange}
                />
                <datalist id="NameValuationAgency">
                  <option value="MR. PANKAJ SUDAM BAGUL Mb.No.9422772414, mail–vastuvishwashubhum@gmail.com" />
                  <option value="VASTUVISHWA , PANKAJ SUDAM BAGUL" />
                </datalist><br />
              </div>

              <div>
                <label htmlFor="iflDateOfReport">Date of Report :</label><br />
                <input
                  type="text"
                  name="iflDateOfReport"
                  id="iflDateOfReport"
                  className={styles.input}
                  value={formData.iflDateOfReport || formData.IflDateOfReport || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="iflBranchName">Branch name :</label><br />
                <input
                  type="text"
                  name="iflBranchName"
                  id="iflBranchName"
                  className={styles.input}
                  value={formData.iflBranchName || formData.IflBranchName || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="requestedFrom">Distance :</label><br />
                <input
                  type="text"
                  name="requestedFrom"
                  id="requestedFrom"
                  className={styles.input}
                  value={formData.requestedFrom || formData.RequestedFrom || formData.Requestfrom || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="transactionType">Loan Type :</label><br />
                <input
                  type="text"
                  name="transactionType"
                  id="transactionType"
                  className={styles.input}
                  value={formData.transactionType || formData.TransactionType || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="iflApplicantsName">Name of Customer :</label><br />
                <input
                  type="text"
                  name="iflApplicantsName"
                  id="iflApplicantsName"
                  className={styles.input}
                  value={formData.iflApplicantsName || formData.IflApplicantsName || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="coApplicantsName">Name of Co-Applicant :</label><br />
                <input
                  type="text"
                  name="coApplicantsName"
                  id="coApplicantsName"
                  className={styles.input}
                  value={formData.coApplicantsName || formData.CoApplicantsName || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="personMetAtSiteName">Contact Persons/ Nos :</label><br />
                <input
                  type="text"
                  name="personMetAtSiteName"
                  id="personMetAtSiteName"
                  className={styles.input}
                  value={formData.personMetAtSiteName || formData.PersonMetAtSiteName || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="currentOwnerSellerName">Name of Property Owner :</label><br />
                <input
                  type="text"
                  name="currentOwnerSellerName"
                  id="currentOwnerSellerName"
                  className={styles.input}
                  value={formData.currentOwnerSellerName || formData.CurrentOwnerSellerName || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="statusHolding">Property Holding Type :</label><br />
                <input
                  list="StatusHoldingList"
                  name="statusHolding"
                  id="statusHolding"
                  className={styles.input}
                  value={formData.statusHolding || formData.StatusHolding || ""}
                  onChange={handleChange}
                />
                <datalist id="StatusHoldingList">
                  <option value="Free Hold" />
                  <option value="Lease Holding" />
                </datalist><br />
              </div>

              <div>
                <label htmlFor="PropertyUsage">Property Usage :</label><br />
                <input
                  list="PropertyUsageList"
                  name="PropertyUsage"
                  id="PropertyUsage"
                  className={styles.input}
                  value={formData.propertyUsage || formData.PropertyUsage || ""}
                  onChange={handleChange}
                />
                <datalist id="PropertyUsageList">
                  <option value="Residential" />
                  <option value="Shop" />
                  <option value="Godown" />
                  <option value="Office" />
                  <option value="Industrial" />
                  <option value="Plot" />
                  <option value="Commercial" />
                </datalist><br />
              </div>

              <div>
                <label htmlFor="OtherDocuments">Area Authorized as per TCP :</label><br />
                <input
                  type="text"
                  name="OtherDocuments"
                  id="OtherDocuments"
                  className={styles.input}
                  value={formData.otherDocuments || formData.OtherDocuments || ""}
                  onChange={handleChange}
                /><br />
              </div>

                  <div>
                    <div>
                      <label htmlFor="TypeOfRoad">Approach Road Type :</label><br />
                      <input
                        list="TypeOfRoadList"
                        name="TypeOfRoad"
                        id="TypeOfRoad"
                        className={styles.input}
                        value={formData.typeOfRoad || formData.TypeOfRoad || ""}
                        onChange={handleChange}
                      />
                      <datalist id="TypeOfRoadList">
                        <option value="Concrete" />
                        <option value="Tar" />
                        <option value="WBM" />
                        <option value="Pandhan Road" />
                      </datalist><br />
                    </div>

                    <div>
                      <label htmlFor="WidthOfRoad">Width of Road (Feet) :</label><br />
                      <input
                        list="WidthOfRoadList"
                        name="WidthOfRoad"
                        id="WidthOfRoad"
                        className={styles.input}
                        value={formData.widthOfRoad || formData.WidthOfRoad || ""}
                        onChange={handleChange}
                      />
                      <datalist id="WidthOfRoadList">
                        <option value="5 feet" />
                        <option value="10 Feet" />
                        <option value="15 feet" />
                        <option value="20 feet" />
                      </datalist><br />
                    </div>

                    <div>
                      <label htmlFor="ClassOfLocality">Neighborhood Type :</label><br />
                      <input
                        list="ClassOfLocalityList"
                        name="ClassOfLocality"
                        id="ClassOfLocality"
                        className={styles.input}
                        value={formData.classOfLocality || formData.ClassOfLocality || ""}
                        onChange={handleChange}
                      />
                      <datalist id="ClassOfLocalityList">
                        <option value="High-end Class" />
                        <option value="Upper-Mid-end Class" />
                        <option value="Mid-end Class" />
                        <option value="Lower Class" />
                      </datalist><br />
                    </div>

                    <div>
                      <label htmlFor="InfrastructureInArea">Marketability :</label><br />
                      <input
                        list="InfrastructureList"
                        name="InfrastructureInArea"
                        id="InfrastructureInArea"
                        className={styles.input}
                        value={formData.infrastructureInArea || formData.InfrastructureInArea || ""}
                        onChange={handleChange}
                      />
                      <datalist id="InfrastructureList">
                        <option value="Poor" />
                        <option value="Average" />
                        <option value="Good" />
                        <option value="Very Good" />
                      </datalist><br />
                    </div>
                  </div>

                  <div>
                    <lable>Accessibility</lable>
                    <div>
                      <label htmlFor="connectivity">Connectivity :</label><br />
                      <input
                        list="ConnectivityList"
                        name="connectivity"
                        id="connectivity"
                        className={styles.input}
                        value={formData.connectivity || formData.Connectivity || ""}
                        onChange={handleChange}
                      />
                      <datalist id="ConnectivityList">
                        <option value="Available." />
                        <option value="Not Available." />
                      </datalist><br />
                    </div>

                    <div>
                      <label htmlFor="DistanceFromMainMarket">Proximity to amenities :</label><br />
                      <input
                        type="text"
                        name="DistanceFromMainMarket"
                        id="DistanceFromMainMarket"
                        className={styles.input}
                        value={formData.distanceFromMainMarket || formData.DistanceFromMainMarket || ""}
                        onChange={handleChange}
                      /><br />
                    </div>
                  </div>

                  <div>
                    <div>
                      <label htmlFor="siteAccess">Site Access :</label><br />
                      <input
                        list="SiteAccessList"
                        name="siteAccess"
                        id="siteAccess"
                        className={styles.input}
                        value={formData.siteAccess || formData.SiteAccess || ""}
                        onChange={handleChange}
                      />
                      <datalist id="SiteAccessList">
                        <option value="Available." />
                        <option value="Not Available." />
                      </datalist><br />
                    </div>

                    <div>
                      <label htmlFor="isthepropertywithinmunicipalLimit">Within Municipal Limits :</label><br />
                      <input
                        list="MunicipalLimitList"
                        name="isthepropertywithinmunicipalLimit"
                        id="isthepropertywithinmunicipalLimit"
                        className={styles.input}
                        value={formData.isthepropertywithinmunicipalLimit || formData.IsthepropertywithinmunicipalLimit || ""}
                        onChange={handleChange}
                      />
                      <datalist id="MunicipalLimitList">
                        <option value="Yes" />
                        <option value="No" />
                      </datalist><br />
                    </div>
                  </div>

              <div>
                <lable>Property Identified Through</lable>

                <div>
                  <label htmlFor="iflPropertyDemarcated">Site/ Plot demarcation :</label><br />
                  <input
                    list="IflPropertyDemarcatedList"
                    name="iflPropertyDemarcated"
                    id="iflPropertyDemarcated"
                    className={styles.input}
                    value={formData.iflPropertyDemarcated || formData.IflPropertyDemarcated || ""}
                    onChange={handleChange}
                  />
                  <datalist id="IflPropertyDemarcatedList">
                    <option value="Yes" />
                    <option value="No" />
                  </datalist><br />
                </div>

                <div>
                  <label htmlFor="neighborInquiry">Neighbor's inquiry :</label><br />
                  <input
                    list="NeighborInquiryList"
                    name="neighborInquiry"
                    id="neighborInquiry"
                    className={styles.input}
                    value={formData.neighborInquiry || formData.NeighborInquiry || ""}
                    onChange={handleChange}
                  />
                  <datalist id="NeighborInquiryList">
                    <option value="Yes" />
                    <option value="No" />
                  </datalist><br />
                </div>

                <div>
                  <label htmlFor="PropertyIdentifiedThrough">Property Identified through :</label><br />
                  <input
                    list="PropertyIdentifiedThroughList"
                    name="PropertyIdentifiedThrough"
                    id="PropertyIdentifiedThrough"
                    className={styles.input}
                    value={formData.propertyIdentifiedThrough || formData.PropertyIdentifiedThrough || ""}
                    onChange={handleChange}
                  />
                  <datalist id="PropertyIdentifiedThroughList">
                    <option value="Person met at Site" />
                  </datalist><br />
                </div>

                <div>
                  <label htmlFor="eMeterMatching">E meter is matching :</label><br />
                  <input
                    list="EMeterMatchingList"
                    name="eMeterMatching"
                    id="eMeterMatching"
                    className={styles.input}
                    value={formData.eMeterMatching || formData.EMeterMatching || ""}
                    onChange={handleChange}
                  />
                  <datalist id="EMeterMatchingList">
                    <option value="Yes" />
                    <option value="No" />
                  </datalist><br />
                </div>

                <div>
                  <label htmlFor="contactNoForPersonMet">Surrounding Development / Habitation (Percentage) :</label><br />
                  <input
                    type="text"
                    name="contactNoForPersonMet"
                    id="contactNoForPersonMet"
                    className={styles.input}
                    value={formData.contactNoForPersonMet || formData.ContactNoForPersonMet || ""}
                    onChange={handleChange}
                  /><br />
                </div>
              </div>

              <div>
                <label htmlFor="personContactedAtSite">Name of the person contacted at site (if any)</label><br />
                <input
                  type="text"
                  name="personContactedAtSite"
                  id="personContactedAtSite"
                  className={styles.input}
                  value={formData.personContactedAtSite || formData.PersonContactedAtSite || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="isNearWaterBody">Water body</label><br />
                <input
                  list="WaterBodyList"
                  name="isNearWaterBody"
                  id="isNearWaterBody"
                  className={styles.input}
                  value={formData.isNearWaterBody || formData.IsNearWaterBody || ""}
                  onChange={handleChange}
                />
                <datalist id="WaterBodyList">
                  <option value="Yes" />
                  <option value="No" />
                </datalist><br />
              </div>
              <div>
                <label htmlFor="basicAmenitiesAvailable">Whether basic amenities like water, electricity, road, sewerage, telephone are available ?</label><br />
                <input
                  list="BasicAmenitiesList"
                  name="basicAmenitiesAvailable"
                  id="basicAmenitiesAvailable"
                  className={styles.input}
                  value={formData.basicAmenitiesAvailable || formData.BasicAmenitiesAvailable || ""}
                  onChange={handleChange}
                />
                <datalist id="BasicAmenitiesList">
                  <option value="Yes" />
                  <option value="No" />
                </datalist><br />
              </div>

              <div>
                <label htmlFor="iflDateOfSiteVisit">Date of Site Visit :</label><br />
                <input
                  type="text"
                  name="iflDateOfSiteVisit"
                  id="iflDateOfSiteVisit"
                  className={styles.input}
                  value={formData.iflDateOfSiteVisit || formData.IflDateOfSiteVisit || ""}
                  onChange={handleChange}
                /><br />
              </div>
            </>
          )}

          {/* PAGE 3: Boundaries & Dimensions */}
          {currentPage === 3 && (
            <>
              <div>
                <lable>Property Dimensions (As per Document)</lable>
                <div>
                  <label htmlFor="LegalAreaEast">East :</label><br />
                  <input
                    type="text"
                    name="LegalAreaEast"
                    id="LegalAreaEast"
                    value={formData.legalAreaEast || formData.LegalAreaEast || ""}
                    className={styles.input}
                    onChange={handleChange}
                  /><br />
                </div>
                <div>
                  <label htmlFor="LegalAreaWest">West :</label><br />
                  <input
                    type="text"
                    name="LegalAreaWest"
                    id="LegalAreaWest"
                    value={formData.legalAreaWest || formData.LegalAreaWest || ""}
                    className={styles.input}
                    onChange={handleChange}
                  /><br />
                </div>
                <div>
                  <label htmlFor="LegalAreaNorth">North :</label><br />
                  <input
                    type="text"
                    name="LegalAreaNorth"
                    id="LegalAreaNorth"
                    value={formData.legalAreaNorth || formData.LegalAreaNorth || ""}
                    className={styles.input}
                    onChange={handleChange}
                  /><br />
                </div>
                <div>
                  <label htmlFor="LegalAreaSouth">South :</label><br />
                  <input
                    type="text"
                    name="LegalAreaSouth"
                    id="LegalAreaSouth"
                    value={formData.legalAreaSouth || formData.LegalAreaSouth || ""}
                    className={styles.input}
                    onChange={handleChange}
                  /><br />
                </div>
                <div>
                  <label htmlFor="LegalTotalArea">Total in sft :</label><br />
                  <input
                    type="text"
                    name="LegalTotalArea"
                    id="LegalTotalArea"
                    value={formData.legalTotalArea || formData.LegalTotalArea || ""}
                    className={styles.input}
                    onChange={handleChange}
                  /><br />
                </div>
              </div>

              <div>
                <label htmlFor="ActualAreaEast">East :</label><br />
                <input
                  type="text"
                  name="ActualAreaEast"
                  id="ActualAreaEast"
                  value={formData.actualAreaEast || formData.ActualAreaEast || ""}
                  className={styles.input}
                  onChange={handleChange}
                /><br />
              </div>
              <div>
                <label htmlFor="ActualAreaWest">West :</label><br />
                <input
                  type="text"
                  name="ActualAreaWest"
                  id="ActualAreaWest"
                  value={formData.actualAreaWest || formData.ActualAreaWest || ""}
                  className={styles.input}
                  onChange={handleChange}
                /><br />
              </div>
              <div>
                <label htmlFor="ActualAreaNorth">North :</label><br />
                <input
                  type="text"
                  name="ActualAreaNorth"
                  id="ActualAreaNorth"
                  value={formData.actualAreaNorth || formData.ActualAreaNorth || ""}
                  className={styles.input}
                  onChange={handleChange}
                /><br />
              </div>
              <div>
                <label htmlFor="ActualAreaSouth">South :</label><br />
                <input
                  type="text"
                  name="ActualAreaSouth"
                  id="ActualAreaSouth"
                  value={formData.actualAreaSouth || formData.ActualAreaSouth || ""}
                  className={styles.input}
                  onChange={handleChange}
                /><br />
              </div>
              <div>
                <label htmlFor="ActualTotalArea">Total in sft :</label><br />
                <input
                  type="text"
                  name="ActualTotalArea"
                  id="ActualTotalArea"
                  value={formData.actualTotalArea || formData.ActualTotalArea || ""}
                  className={styles.input}
                  onChange={handleChange}
                /><br />
              </div>

                  <div>
                    <lable>Site Boundaries</lable>

                    <div>
                      <lable>Site Boundaries (As per Documents)</lable>
                      <div>
                        <label htmlFor="docBoundaryNorth">North :</label><br />
                        <input
                          type="text"
                          name="docBoundaryNorth"
                          id="docBoundaryNorth"
                          className={styles.input}
                          value={formData.docBoundaryNorth || formData.DocBoundaryNorth || ""}
                          onChange={handleChange}
                        /><br />
                      </div>
                      <div>
                        <label htmlFor="docBoundaryEast">East :</label><br />
                        <input
                          type="text"
                          name="docBoundaryEast"
                          id="docBoundaryEast"
                          className={styles.input}
                          value={formData.docBoundaryEast || formData.DocBoundaryEast || ""}
                          onChange={handleChange}
                        /><br />
                      </div>
                      <div>
                        <label htmlFor="docBoundaryWest">West :</label><br />
                        <input
                          type="text"
                          name="docBoundaryWest"
                          id="docBoundaryWest"
                          className={styles.input}
                          value={formData.docBoundaryWest || formData.DocBoundaryWest || ""}
                          onChange={handleChange}
                        /><br />
                      </div>
                      <div>
                        <label htmlFor="docBoundarySouth">South :</label><br />
                        <input
                          type="text"
                          name="docBoundarySouth"
                          id="docBoundarySouth"
                          className={styles.input}
                          value={formData.docBoundarySouth || formData.DocBoundarySouth || ""}
                          onChange={handleChange}
                        /><br />
                      </div>
                    </div>

                    <div>
                      <lable>Site Boundaries (Actual as verified at time of site visit)</lable>
                      <div>
                        <label htmlFor="actualBoundaryNorth">North :</label><br />
                        <input
                          type="text"
                          name="actualBoundaryNorth"
                          id="actualBoundaryNorth"
                          className={styles.input}
                          value={formData.actualBoundaryNorth || formData.ActualBoundaryNorth || ""}
                          onChange={handleChange}
                        /><br />
                      </div>
                      <div>
                        <label htmlFor="actualBoundaryEast">East :</label><br />
                        <input
                          type="text"
                          name="actualBoundaryEast"
                          id="actualBoundaryEast"
                          className={styles.input}
                          value={formData.actualBoundaryEast || formData.ActualBoundaryEast || ""}
                          onChange={handleChange}
                        /><br />
                      </div>
                      <div>
                        <label htmlFor="actualBoundaryWest">West :</label><br />
                        <input
                          type="text"
                          name="actualBoundaryWest"
                          id="actualBoundaryWest"
                          className={styles.input}
                          value={formData.actualBoundaryWest || formData.ActualBoundaryWest || ""}
                          onChange={handleChange}
                        /><br />
                      </div>
                      <div>
                        <label htmlFor="actualBoundarySouth">South :</label><br />
                        <input
                          type="text"
                          name="actualBoundarySouth"
                          id="actualBoundarySouth"
                          className={styles.input}
                          value={formData.actualBoundarySouth || formData.ActualBoundarySouth || ""}
                          onChange={handleChange}
                        /><br />
                      </div>
                    </div>

                    <div>
                      <lable>Site Boundaries (As per Endorsement)</lable>
                      <div>
                        <label htmlFor="endorsementBoundaryNorth">North :</label><br />
                        <input
                          type="text"
                          name="endorsementBoundaryNorth"
                          id="endorsementBoundaryNorth"
                          className={styles.input}
                          value={formData.endorsementBoundaryNorth || formData.EndorsementBoundaryNorth || ""}
                          onChange={handleChange}
                        /><br />
                      </div>
                      <div>
                        <label htmlFor="endorsementBoundaryEast">East :</label><br />
                        <input
                          type="text"
                          name="endorsementBoundaryEast"
                          id="endorsementBoundaryEast"
                          className={styles.input}
                          value={formData.endorsementBoundaryEast || formData.EndorsementBoundaryEast || ""}
                          onChange={handleChange}
                        /><br />
                      </div>
                      <div>
                        <label htmlFor="endorsementBoundaryWest">West :</label><br />
                        <input
                          type="text"
                          name="endorsementBoundaryWest"
                          id="endorsementBoundaryWest"
                          className={styles.input}
                          value={formData.endorsementBoundaryWest || formData.EndorsementBoundaryWest || ""}
                          onChange={handleChange}
                        /><br />
                      </div>
                      <div>
                        <label htmlFor="endorsementBoundarySouth">South :</label><br />
                        <input
                          type="text"
                          name="endorsementBoundarySouth"
                          id="endorsementBoundarySouth"
                          className={styles.input}
                          value={formData.endorsementBoundarySouth || formData.EndorsementBoundarySouth || ""}
                          onChange={handleChange}
                        /><br />
                      </div>
                    </div>
                  </div>
            </>
          )}

          {/* PAGE 4: Area & Accommodation Details */}
          {currentPage === 4 && (
            <>
              <lable>TECHNICAL DETAILS:</lable>

              <div>
                <label htmlFor="typeOfProperty">Type of Property :</label><br />
                <input
                  list="TypeofPropertyList"
                  name="typeOfProperty"
                  id="typeOfProperty"
                  className={styles.input}
                  value={formData.typeOfProperty || formData.TypeOfProperty || ""}
                  onChange={handleChange}
                />
                <datalist id="TypeofPropertyList">
                  <option value="Flat" />
                  <option value="Bungalow" />
                  <option value="Row House" />
                  <option value="Duplex" />
                  <option value="Shop" />
                  <option value="Godown" />
                  <option value="Office" />
                  <option value="Industrial" />
                  <option value="Plot" />
                  <option value="Under-Construction" />
                </datalist><br />
              </div>

              <div>
                <label htmlFor="NoOfFloors">No. Of Stories :</label><br />
                <input
                  list="NoOfFloorsList"
                  name="NoOfFloors"
                  id="NoOfFloors"
                  className={styles.input}
                  value={formData.noOfFloors || formData.NoOfFloors || ""}
                  onChange={handleChange}
                />
                <datalist id="NoOfFloorsList">
                  <option value="Ground + one" />
                  <option value="Ground + two" />
                  <option value="Ground + Three" />
                </datalist><br />
              </div>

              <div>
                <label htmlFor="tenantOccupied">Tenant Occupied :</label><br />
                <input
                  list="TenantOccupiedList"
                  name="tenantOccupied"
                  id="tenantOccupied"
                  className={styles.input}
                  value={formData.tenantOccupied || formData.TenantOccupied || ""}
                  onChange={handleChange}
                />
                <datalist id="TenantOccupiedList">
                  <option value="Yes" />
                  <option value="No" />
                </datalist><br />
              </div>
              <div>
                <label htmlFor="noOfTenantsDetails">No. of Tenants / Details :</label><br />
                <input
                  type="text"
                  name="noOfTenantsDetails"
                  id="noOfTenantsDetails"
                  className={styles.input}
                  value={formData.noOfTenantsDetails || formData.NoOfTenantsDetails || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="TypeOfStructure">Construction Type :</label><br />
                <input
                  list="TypeOfStructureList"
                  name="TypeOfStructure"
                  id="TypeOfStructure"
                  className={styles.input}
                  value={formData.typeOfStructure || formData.TypeOfStructure || ""}
                  onChange={handleChange}
                />
                <datalist id="TypeOfStructureList">
                  <option value="RCC" />
                  <option value="Load Bearing" />
                  <option value="Steel Structure with bricks wall And AC Sheet roofing" />
                </datalist><br />
              </div>

              <div>
                <label htmlFor="noOfLifts">No. of lifts :</label><br />
                <input
                  type="text"
                  name="noOfLifts"
                  id="noOfLifts"
                  className={styles.input}
                  value={formData.noOfLifts || formData.NoOfLifts || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <lable>Accommodation Details</lable>

              <div>
                <label htmlFor="basementFloor">Basement Floor :</label><br />
                <input
                  type="text"
                  name="basementFloor"
                  id="basementFloor"
                  className={styles.input}
                  value={formData.basementFloor || formData.BasementFloor || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="mezzanineFloor">Mezzanine Floor :</label><br />
                <input
                  type="text"
                  name="mezzanineFloor"
                  id="mezzanineFloor"
                  className={styles.input}
                  value={formData.mezzanineFloor || formData.MezzanineFloor || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="groundFloor">Ground Floor :</label><br />
                <input
                  type="text"
                  name="groundFloor"
                  id="groundFloor"
                  className={styles.input}
                  value={formData.groundFloor || formData.GroundFloor || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="firstFloor">First Floor :</label><br />
                <input
                  type="text"
                  name="firstFloor"
                  id="firstFloor"
                  className={styles.input}
                  value={formData.firstFloor || formData.FirstFloor || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="secondFloor">Second Floor :</label><br />
                <input
                  type="text"
                  name="secondFloor"
                  id="secondFloor"
                  className={styles.input}
                  value={formData.secondFloor || formData.SecondFloor || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="upperFloors">Any other Upper floors :</label><br />
                <input
                  type="text"
                  name="upperFloors"
                  id="upperFloors"
                  className={styles.input}
                  value={formData.upperFloors || formData.UpperFloors || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="floorNoForFlat">Floor No in case of Flat :</label><br />
                <input
                  type="number"
                  name="floorNoForFlat"
                  id="floorNoForFlat"
                  className={styles.input}
                  value={formData.floorNoForFlat || formData.FloorNoForFlat || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="accommodationOfFlat">Accommodation of Flat :</label><br />
                <input
                  type="number"
                  name="accommodationOfFlat"
                  id="accommodationOfFlat"
                  className={styles.input}
                  value={formData.accommodationOfFlat || formData.AccommodationOfFlat || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="accommodationOfFlatExtra">Is the property an independent unit & has independent access :</label><br />
                <input
                  type="number"
                  name="accommodationOfFlatExtra"
                  id="accommodationOfFlatExtra"
                  className={styles.input}
                  value={formData.accommodationOfFlatExtra || formData.AccommodationOfFlatExtra || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <lable>Floor wise Occupancy (As per Client / Contact person met at site)</lable>

                <div>
                  <label htmlFor="floorwiseContactPerson">Contact person met at site :</label><br />
                  <input
                    type="text"
                    name="floorwiseContactPerson"
                    id="floorwiseContactPerson"
                    className={styles.input}
                    value={formData.floorwiseContactPerson || formData.FloorwiseContactPerson || ""}
                    onChange={handleChange}
                  /><br />
                </div>

                <div>
                  <label htmlFor="OccupationStatus">Occupant :</label><br />
                  <input
                    list="OccupationStatusList"
                    name="OccupationStatus"
                    id="OccupationStatus"
                    className={styles.input}
                    value={formData.occupationStatus || formData.OccupationStatus || ""}
                    onChange={handleChange}
                  />
                  <datalist id="OccupationStatusList">
                    <option value="Self" />
                    <option value="Rented" />
                    <option value="Vacant" />
                    <option value="Under-Construction" />
                  </datalist><br />
                </div>

                <div>
                  <label htmlFor="Pincode">Details of commercial usage if any :</label><br />
                  <input
                    type="text"
                    name="Pincode"
                    id="Pincode"
                    className={styles.input}
                    value={formData.pincode || formData.Pincode || ""}
                    onChange={handleChange}
                  /><br />
                </div>
              </div>
            </>
          )}

          {/* PAGE 5: Building Approvals & Related Documents */}
          {currentPage === 5 && (
            <>
              <div>
                <label htmlFor="sanctionPlanProvided">Sanction plan provided :</label><br />
                <input
                  type="text"
                  name="sanctionPlanProvided"
                  id="sanctionPlanProvided"
                  className={styles.input}
                  value={formData.sanctionPlanProvided || formData.SanctionPlanProvided || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="sanctionPermitNo">Sanction/ Permit No. :</label><br />
                <input
                  type="text"
                  name="sanctionPermitNo"
                  id="sanctionPermitNo"
                  className={styles.input}
                  value={formData.sanctionPermitNo || formData.SanctionPermitNo || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="dateOfSanctionNoOfFloors">Date of Sanction / No. of Floors sanctioned :</label><br />
                <input
                  type="text"
                  name="dateOfSanctionNoOfFloors"
                  id="dateOfSanctionNoOfFloors"
                  className={styles.input}
                  value={formData.dateOfSanctionNoOfFloors || formData.DateOfSanctionNoOfFloors || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="sanctionValidTill">Valid Till :</label><br />
                <input
                  type="text"
                  name="sanctionValidTill"
                  id="sanctionValidTill"
                  className={styles.input}
                  value={formData.sanctionValidTill || formData.SanctionValidTill || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="sanctionedAreas">Sanctioned Areas :</label><br />
                <input
                  type="text"
                  name="sanctionedAreas"
                  id="sanctionedAreas"
                  className={styles.input}
                  value={formData.sanctionedAreas || formData.SanctionedAreas || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="sanctioningAuthority">Sanctioning Authority :</label><br />
                <input
                  type="text"
                  name="sanctioningAuthority"
                  id="sanctioningAuthority"
                  className={styles.input}
                  value={formData.sanctioningAuthority || formData.SanctioningAuthority || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="municipalDaCompliance">Municipal / DA Compliance (Compliance to maximum permissible area) :</label><br />
                <input
                  type="text"
                  name="municipalDaCompliance"
                  id="municipalDaCompliance"
                  className={styles.input}
                  value={formData.municipalDaCompliance || formData.MunicipalDaCompliance || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="CommencementCertificate">Commencement Certificate :</label><br />
                <input
                  type="text"
                  name="CommencementCertificate"
                  id="CommencementCertificate"
                  className={styles.input}
                  value={formData.commencementCertificate || formData.CommencementCertificate || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="documentsProvided">Documents as Provided :</label><br />
                <input
                  type="text"
                  name="documentsProvided"
                  id="documentsProvided"
                  className={styles.input}
                  value={formData.documentsProvided || formData.DocumentsProvided || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="PropertyFallsUnderCycloneZone">Grant property / Sanad</label><br />
                <input
                  list="CycloneZoneList"
                  name="PropertyFallsUnderCycloneZone"
                  id="PropertyFallsUnderCycloneZone"
                  className={styles.input}
                  value={formData.propertyFallsUnderCycloneZone || formData.PropertyFallsUnderCycloneZone || ""}
                  onChange={handleChange}
                />
                <datalist id="CycloneZoneList">
                  <option value="Yes" />
                  <option value="No" />
                </datalist><br />
              </div>

              <div>
                <label htmlFor="AnyRiskOfDemolition">Demolition Risk:</label><br />
                <input
                  list="DemolitionRiskList"
                  name="AnyRiskOfDemolition"
                  id="AnyRiskOfDemolition"
                  className={styles.input}
                  value={formData.anyRiskOfDemolition || formData.AnyRiskOfDemolition || ""}
                  onChange={handleChange}
                />
                <datalist id="DemolitionRiskList">
                  <option value="Yes" />
                  <option value="No" />
                </datalist><br />
              </div>

              <div>
                <label htmlFor="isCoveredUnderPMAY">Is property covered under PMAY.</label><br />
                <input
                  list="PMAYList"
                  name="isCoveredUnderPMAY"
                  id="isCoveredUnderPMAY"
                  className={styles.input}
                  value={formData.isCoveredUnderPMAY || formData.IsCoveredUnderPMAY || ""}
                  onChange={handleChange}
                />
                <datalist id="PMAYList">
                  <option value="Not Available" />
                  <option value="Available" />
                </datalist><br />
              </div>
            </>
          )}

          {/* PAGE 6: Guideline Value */}
          {currentPage === 6 && (
            <>
              <div>
                <lable>Land</lable>
                <div>
                  <label htmlFor="landGuidelineTotalArea">Total Area in Sft :</label><br />
                  <input
                    type="text"
                    name="landGuidelineTotalArea"
                    id="landGuidelineTotalArea"
                    placeholder=""
                    className={styles.input}
                    value={formData.landGuidelineTotalArea || formData.LandGuidelineTotalArea || ""}
                    onChange={handleChange}
                  /><br />
                </div>
                <div>
                  <label htmlFor="landGuidelineRate">Government Guideline Value / DLC Rate Sft :</label><br />
                  <input
                    type="text"
                    name="landGuidelineRate"
                    id="landGuidelineRate"
                    placeholder=""
                    className={styles.input}
                    value={formData.landGuidelineRate || formData.LandGuidelineRate || ""}
                    onChange={handleChange}
                  /><br />
                </div>
                <div>
                  <label htmlFor="landGuidelineValue">Value of Property in Rs. :</label><br />
                  <input
                    type="text"
                    name="landGuidelineValue"
                    id="landGuidelineValue"
                    placeholder=""
                    className={styles.input}
                    value={formData.landGuidelineValue || formData.LandGuidelineValue || ""}
                    onChange={handleChange}
                  /><br />
                </div>
              </div>

              <div>
                <lable>Construction Component GF RCC</lable>
                <div>
                  <label htmlFor="constructionGuidelineTotalArea">Total Area in Sft :</label><br />
                  <input
                    type="text"
                    name="constructionGuidelineTotalArea"
                    id="constructionGuidelineTotalArea"
                    placeholder=""
                    className={styles.input}
                    value={formData.constructionGuidelineTotalArea || formData.ConstructionGuidelineTotalArea || ""}
                    onChange={handleChange}
                  /><br />
                </div>
                <div>
                  <label htmlFor="constructionGuidelineRate">Government Guideline Value / DLC Rate Sft :</label><br />
                  <input
                    type="text"
                    name="constructionGuidelineRate"
                    id="constructionGuidelineRate"
                    placeholder=""
                    className={styles.input}
                    value={formData.constructionGuidelineRate || formData.ConstructionGuidelineRate || ""}
                    onChange={handleChange}
                  /><br />
                </div>
                <div>
                  <label htmlFor="constructionGuidelineValue">Value of Property in Rs. :</label><br />
                  <input
                    type="text"
                    name="constructionGuidelineValue"
                    id="constructionGuidelineValue"
                    placeholder=""
                    className={styles.input}
                    value={formData.constructionGuidelineValue || formData.ConstructionGuidelineValue || ""}
                    onChange={handleChange}
                  /><br />
                </div>
              </div>

              <div>
                <label htmlFor="totalValueOfProperty">Total Value of the Property</label><br />
                <input
                  type="text"
                  name="totalValueOfProperty"
                  id="totalValueOfProperty"
                  className={styles.input}
                  value={formData.totalValueOfProperty || formData.TotalValueOfProperty || ""}
                  onChange={handleChange}
                /><br />
              </div>
            </>
          )}

          {/* PAGE 7: Property Valuation */}
          {currentPage === 7 && (
            <>
              <lable>Valuation of the Property</lable>

              <div>
                <lable>Land Component</lable>
                <div>
                  <label htmlFor="RecommendedRate">Permissible Area (In sq. Ft.) :</label><br />
                  <input
                    type="text"
                    name="RecommendedRate"
                    id="RecommendedRate"
                    className={styles.input}
                    value={formData.recommendedRate || formData.RecommendedRate || ""}
                    onChange={handleChange}
                  /><br />
                </div>
                <div>
                  <label htmlFor="LandPlotArea">Rate (Per Sq. Ft.) :</label><br />
                  <input
                    type="text"
                    name="LandPlotArea"
                    id="LandPlotArea"
                    className={styles.input}
                    value={formData.landPlotArea || formData.LandPlotArea || ""}
                    onChange={handleChange}
                  /><br />
                </div>
                <div>
                  <label htmlFor="TotalLandValue">Total Value (₹) :</label><br />
                  <input
                    type="text"
                    name="TotalLandValue"
                    id="TotalLandValue"
                    value={formData.totalLandValue || formData.TotalLandValue || ""}
                    readOnly
                    className={styles.readOnlyInput}
                  /><br />
                </div>
              </div>

              <lable>Construction Component</lable>
              <div>
                <label htmlFor="AdoptableBuiltUpArea">Permissible Area (In sq. Ft.) :</label><br />
                <input
                  type="text"
                  name="AdoptableBuiltUpArea"
                  id="AdoptableBuiltUpArea"
                  className={styles.input}
                  value={formData.adoptableBuiltUpArea || formData.AdoptableBuiltUpArea || ""}
                  onChange={handleChange}
                /><br />
              </div>
              <div>
                <label htmlFor="ConstructionCost">Rate (Per Sq. Ft.) :</label><br />
                <input
                  type="text"
                  name="ConstructionCost"
                  id="ConstructionCost"
                  className={styles.input}
                  value={formData.constructionCost || formData.ConstructionCost || ""}
                  onChange={handleChange}
                /><br />
              </div>
              <div>
                <label htmlFor="Totalvalue">Total Value (₹) :</label><br />
                <input
                  type="text"
                  name="Totalvalue"
                  id="Totalvalue"
                  value={formData.totalvalue || formData.Totalvalue || ""}
                  readOnly
                  className={styles.readOnlyInput}
                /><br />
              </div>

              <div>
                <label htmlFor="amenitiesUnderConstruction">Amenities :</label><br />
                <input
                  type="text"
                  name="amenitiesUnderConstruction"
                  id="amenitiesUnderConstruction"
                  className={styles.input}
                  value={formData.amenitiesUnderConstruction || formData.AmenitiesUnderConstruction || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="TotalConstructionValue">Total Value of the Property as on Date:</label><br />
                <input
                  type="text"
                  name="TotalConstructionValue"
                  id="TotalConstructionValue"
                  className={styles.input}
                  value={formData.totalConstructionValue || formData.TotalConstructionValue || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="valueAfterCompletion">If Under Construction - Value of the property after completion :</label><br />
                <input
                  type="text"
                  name="valueAfterCompletion"
                  id="valueAfterCompletion"
                  value={formData.valueAfterCompletion || formData.ValueAfterCompletion || ""}
                  readOnly
                  className={styles.readOnlyInput}
                /><br />
              </div>
            </>
          )}

          {/* PAGE 8: Construction Details */}
          {currentPage === 8 && (
            <>
              <div>
                <label htmlFor="stageOfConstruction">Stage of construction :</label><br />
                <input
                  type="text"
                  name="stageOfConstruction"
                  id="stageOfConstruction"
                  className={styles.input}
                  value={formData.stageOfConstruction || formData.StageOfConstruction || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <lable>Building Finishes & Construction Details</lable>

              <div>
                <label htmlFor="ExternalFinishing">Exterior :</label><br />
                <input
                  list="ExternalFinishingList"
                  name="ExternalFinishing"
                  id="ExternalFinishing"
                  className={styles.input}
                  value={formData.externalFinishing || formData.ExternalFinishing || ""}
                  onChange={handleChange}
                />
                <datalist id="ExternalFinishingList">
                  <option value="Average" />
                  <option value="Fair" />
                  <option value="Good" />
                  <option value="Very Good" />
                  <option value="Under-Construction" />
                </datalist><br />
              </div>

              <div>
                <label htmlFor="interiorFinishing">Interior :</label><br />
                <input
                  list="InteriorFinishingList"
                  name="interiorFinishing"
                  id="interiorFinishing"
                  className={styles.input}
                  value={formData.interiorFinishing || formData.InteriorFinishing || ""}
                  onChange={handleChange}
                />
                <datalist id="InteriorFinishingList">
                  <option value="Average" />
                  <option value="Fair" />
                  <option value="Good" />
                  <option value="Very Good" />
                  <option value="Under-Construction" />
                </datalist><br />
              </div>

              <div>
                <label htmlFor="TypesOfFlooring">Flooring :</label><br />
                <input
                  list="TypesOfFlooringList"
                  name="TypesOfFlooring"
                  id="TypesOfFlooring"
                  className={styles.input}
                  value={formData.typesOfFlooring || formData.TypesOfFlooring || ""}
                  onChange={handleChange}
                />
                <datalist id="TypesOfFlooringList">
                  <option value="Vitrified" />
                  <option value="Granite" />
                  <option value="Marble" />
                  <option value="Italian Marble Flooring" />
                  <option value="Mosaic tile" />
                  <option value="Kota" />
                </datalist><br />
              </div>

              <div>
                <label htmlFor="RoofConstruction">Roof Construction :</label><br />
                <input
                  list="RoofConstructionList"
                  name="RoofConstruction"
                  id="RoofConstruction"
                  className={styles.input}
                  value={formData.roofConstruction || formData.RoofConstruction || ""}
                  onChange={handleChange}
                />
                <datalist id="RoofConstructionList">
                  <option value="RCC" />
                  <option value="Load Bearing" />
                  <option value="Under-Construction" />
                </datalist><br />
              </div>

              <div>
                <label htmlFor="doorWindowFittings">Door / Window Fittings :</label><br />
                <input
                  list="DoorWindowFittingsList"
                  name="doorWindowFittings"
                  id="doorWindowFittings"
                  className={styles.input}
                  value={formData.doorWindowFittings || formData.DoorWindowFittings || ""}
                  onChange={handleChange}
                />
                <datalist id="DoorWindowFittingsList">
                  <option value="Complete" />
                  <option value="Not Complete" />
                </datalist><br />
              </div>

              <div>
                <label htmlFor="PresentAge">Current Age of Property :</label><br />
                <input
                  type="number"
                  name="PresentAge"
                  id="PresentAge"
                  className={styles.input}
                  value={formData.presentAge || formData.PresentAge || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="FuturePhysicalLife">Residual Age :</label><br />
                <input
                  type="number"
                  name="FuturePhysicalLife"
                  id="FuturePhysicalLife"
                  className={styles.input}
                  value={formData.futurePhysicalLife || formData.FuturePhysicalLife || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="PercentageCompletion">Completion Status :</label><br />
                <input
                  type="text"
                  name="PercentageCompletion"
                  id="PercentageCompletion"
                  className={styles.input}
                  value={formData.percentageCompletion || formData.PercentageCompletion || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="RecommendedConstructionValue">Completed :</label><br />
                <input
                  type="text"
                  name="RecommendedConstructionValue"
                  id="RecommendedConstructionValue"
                  className={styles.input}
                  value={formData.recommendedConstructionValue || formData.RecommendedConstructionValue || ""}
                  onChange={handleChange}
                /><br />
              </div>
            </>
          )}

          {/* PAGE 9: Distress/Forced sale Value */}
          {currentPage === 9 && (
            <>
              <div>
                <label htmlFor="TotalForcedDistressedValuecomplete">DISTRESSED / FORCED VALUE :</label><br />
                <input
                  type="text"
                  name="TotalForcedDistressedValuecomplete"
                  id="TotalForcedDistressedValuecomplete"
                  value={formData.totalForcedDistressedValuecomplete || formData.TotalForcedDistressedValuecomplete || ""}
                  readOnly
                  className={styles.readOnlyInput}
                /><br />
              </div>

              <div>
                <label htmlFor="valuationDoneEarlier">Valuation Done Earlier with date of Valuation :</label><br />
                <input
                  type="text"
                  name="valuationDoneEarlier"
                  id="valuationDoneEarlier"
                  className={styles.input}
                  value={formData.valuationDoneEarlier || formData.ValuationDoneEarlier || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="negativityInDetail">Negativity in detail :- </label><br />
                <input
                  type="text"
                  name="negativityInDetail"
                  id="negativityInDetail"
                  className={styles.input}
                  value={formData.negativityInDetail || formData.NegativityInDetail || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="litigationObserved">Any litigation observed on the property :</label><br />
                <input
                  type="text"
                  name="litigationObserved"
                  id="litigationObserved"
                  className={styles.input}
                  value={formData.litigationObserved || formData.LitigationObserved || ""}
                  onChange={handleChange}
                /><br />
              </div>
            </>
          )}

          {/* PAGE 10: Remarks/Observations */}
          {currentPage === 10 && (
            <>
              <lable>NDMA NORMS MET</lable>

              <div>
                <label htmlFor="PropertyFallsUnderSeismicZone">Property falls under Seismic Zone :</label><br />
                <input
                  list="SeismicZoneList"
                  name="PropertyFallsUnderSeismicZone"
                  id="PropertyFallsUnderSeismicZone"
                  className={styles.input}
                  value={formData.propertyFallsUnderSeismicZone || formData.PropertyFallsUnderSeismicZone || ""}
                  onChange={handleChange}
                />
                <datalist id="SeismicZoneList">
                  <option value="Zone I" />
                  <option value="Zone II" />
                  <option value="Zone III" />
                  <option value="Zone IV" />
                  <option value="Zone V" />
                </datalist><br />
              </div>

              <div>
                <label htmlFor="floodProneArea">Flood prone Area :</label><br />
                <input
                  list="FloodProneAreaList"
                  name="floodProneArea"
                  id="floodProneArea"
                  className={styles.input}
                  value={formData.floodProneArea || formData.FloodProneArea || ""}
                  onChange={handleChange}
                />
                <datalist id="FloodProneAreaList">
                  <option value="Yes" />
                  <option value="No" />
                </datalist><br />
              </div>

              <div>
                <label htmlFor="environmentExposure">What is the environment exposure :</label><br />
                <input
                  list="EnvironmentExposureList"
                  name="environmentExposure"
                  id="environmentExposure"
                  className={styles.input}
                  value={formData.environmentExposure || formData.EnvironmentExposure || ""}
                  onChange={handleChange}
                />
                <datalist id="EnvironmentExposureList">
                  <option value="Low" />
                  <option value="Moderate" />
                  <option value="High" />
                </datalist><br />
              </div>

              <div>
                <label htmlFor="CityTownVillage">Which Cyclone Area is the building located in :</label><br />
                <input
                  type="text"
                  name="CityTownVillage"
                  id="CityTownVillage"
                  className={styles.input}
                  value={formData.cityTownVillage || formData.CityTownVillage || ""}
                  onChange={handleChange}
                /><br />
              </div>

              <div>
                <label htmlFor="isLandslideZone">Is in any Landslide Zone the building located in?</label><br />
                <input
                  list="LandslideZoneList"
                  name="isLandslideZone"
                  id="isLandslideZone"
                  className={styles.input}
                  value={formData.isLandslideZone || formData.IsLandslideZone || ""}
                  onChange={handleChange}
                />
                <datalist id="LandslideZoneList">
                  <option value="Yes" />
                  <option value="No" />
                </datalist><br />
              </div>

              <div>
                <label htmlFor="DistanceFromBusStop">Remarks :</label><br />
                <input
                  type="text"
                  name="DistanceFromBusStop"
                  id="DistanceFromBusStop"
                  className={styles.input}
                  value={formData.distanceFromBusStop || formData.DistanceFromBusStop || ""}
                  onChange={handleChange}
                /><br />
              </div>

              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n}>
                  <label htmlFor={`Remark${n}`}>Remark {n} :</label><br />
                  <input
                    type="text"
                    id={`Remark${n}`}
                    name={`remark${n}`}
                    className={styles.input}
                    list={`Remark${n}List`}
                    value={formData[`remark${n}`] || formData[`Remark${n}`] || ""}
                    onChange={handleChange}
                  />
                  <datalist id={`Remark${n}List`}>
                    <option value="" />
                    <option value="Address - " />
                    <option value="Area " />
                    <option value="Report released on the basis of Sale Deed Draft, Sanction Plan,index II, Commencement Certificate,Approvedn Drawing plan" />
                    <option value="Unit number,Name plate and society board is not displayed on site. Property is identified  through Person met at the site" />
                  </datalist>
                  <br />
                </div>
              ))}
            </>
          )}

          {/* PAGE 11: Declaration */}
          {currentPage === 11 && (
            <>
              <lable>Undertaking :</lable>
              <p>
                1. The property has been assessed for tax by the respective authorities. <br />
                2. The construction of the property is within the current FSI Norms and valuation has been considered as per the latest FSI norms permissible in the area.<br />
                3. The building has been constructed within boundaries of the identified plot and no encroachment of neighbouring property.<br />
                4. The property was inspected on{" "}
                <input
                  type="text"
                  name="inspectionDate"
                  id="inspectionDate"
                  placeholder=""
                  className={styles.input}
                  value={formData.inspectionDate || formData.InspectionDate || ""}
                  onChange={handleChange}
                />
              </p><br />
            </>
          )}
          {/* PAGE 12: Photo Uploads */}
          {currentPage === 12 && (
            <>
              <h3>Satellite Map :</h3>
              <label htmlFor="satelliteMap">Upload photo satelite map</label>
              <br />
              <input
                type="file"
                id="satelliteMap"
                className={styles.fileInput}
                name="satelliteMap"
                accept="image/*"
                onChange={(e) => handleImageChange("satelliteMap", e)}
              />
              {(formData.satelliteMap || formData.SatelliteMap) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.satelliteMap || formData.SatelliteMap}
                    alt="Satellite Map Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}

              <h4>PHOTOGRAPHS OF PROPERTY</h4>
              <label htmlFor="hall">Upload photo Hall</label>
              <br />
              <input
                type="file"
                id="hall"
                className={styles.fileInput}
                name="hall"
                accept="image/*"
                onChange={(e) => handleImageChange("hall", e)}
              />
              {(formData.hall || formData.Hall) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.hall || formData.Hall}
                    alt="Hall Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />

              <label htmlFor="kitchen">Upload photo Kichen :</label>
              <br />
              <input
                type="file"
                id="kitchen"
                className={styles.fileInput}
                name="kitchen"
                accept="image/*"
                onChange={(e) => handleImageChange("kitchen", e)}
              />
              {(formData.kitchen || formData.Kitchen) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.kitchen || formData.Kitchen}
                    alt="Kitchen Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />

              <label htmlFor="bedroom">Upload photo Bedroom :</label>
              <br />
              <input
                type="file"
                id="bedroom"
                className={styles.fileInput}
                name="bedroom"
                accept="image/*"
                onChange={(e) => handleImageChange("bedroom", e)}
              />
              {(formData.bedroom || formData.Bedroom) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.bedroom || formData.Bedroom}
                    alt="Bedroom Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />

              <label htmlFor="otherRoom">Upload photo other room :</label>
              <br />
              <input
                type="file"
                id="otherRoom"
                className={styles.fileInput}
                name="otherRoom"
                accept="image/*"
                onChange={(e) => handleImageChange("otherRoom", e)}
              />
              {(formData.otherRoom || formData.OtherRoom) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.otherRoom || formData.OtherRoom}
                    alt="Other Room Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />

              <label htmlFor="otherPhoto">Upload photo other photo :</label>
              <br />
              <input
                type="file"
                id="otherPhoto"
                className={styles.fileInput}
                name="otherPhoto"
                accept="image/*"
                onChange={(e) => handleImageChange("otherPhoto", e)}
              />
              {(formData.otherPhoto || formData.OtherPhoto) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.otherPhoto || formData.OtherPhoto}
                    alt="Other Photo Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />
              <label htmlFor="externalPhoto">Upload photo external photo :</label>
              <br />
              <input
                type="file"
                id="externalPhoto"
                className={styles.fileInput}
                name="externalPhoto"
                accept="image/*"
                onChange={(e) => handleImageChange("externalPhoto", e)}
              />
              {(formData.externalPhoto || formData.ExternalPhoto) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.externalPhoto || formData.ExternalPhoto}
                    alt="External Photo Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />

              <label htmlFor="frontSite">Upload photo front site :</label>
              <br />
              <input
                type="file"
                id="frontSite"
                className={styles.fileInput}
                name="frontSite"
                accept="image/*"
                onChange={(e) => handleImageChange("frontSite", e)}
              />
              {(formData.frontSite || formData.FrontSite) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.frontSite || formData.FrontSite}
                    alt="Front Site Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />

              <label htmlFor="roadSite">Upload photo road site :</label>
              <br />
              <input
                type="file"
                id="roadSite"
                className={styles.fileInput}
                name="roadSite"
                accept="image/*"
                onChange={(e) => handleImageChange("roadSite", e)}
              />
              {(formData.roadSite || formData.RoadSite) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.roadSite || formData.RoadSite}
                    alt="Road Site Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />

              <label htmlFor="selfieWithProperty">Upload photo selfie with property :</label>
              <br />
              <input
                type="file"
                id="selfieWithProperty"
                name="selfieWithProperty"
                accept="image/*"
                className={styles.fileInput}
                onChange={(e) => handleImageChange("selfieWithProperty", e)}
              />
              {(formData.selfieWithProperty || formData.SelfieWithProperty) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.selfieWithProperty || formData.SelfieWithProperty}
                    alt="Selfie with Property Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />

              <label htmlFor="selfieWithPerson">Upload photo selfie with person met at property :</label>
              <br />
              <input
                type="file"
                id="selfieWithPerson"
                className={styles.fileInput}
                name="selfieWithPerson"
                accept="image/*"
                onChange={(e) => handleImageChange("selfieWithPerson", e)}
              />
              {(formData.selfieWithPerson || formData.SelfieWithPerson) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.selfieWithPerson || formData.SelfieWithPerson}
                    alt="Selfie with Person Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />

            </>
          )}

        </div>
        {/* End of Page Content */}

        {/* Navigation Buttons */}
        <div className={styles.navigationButtons}>
          <button
            type="button"
            onClick={handlePrevPage}
            disabled={currentPage === 1}
            className={`${styles.navBtn} ${styles.prevBtn}`}
          >
            ← Previous
          </button>

          <div className={styles.submitRow}>
            <button
              type="button"
              className={styles.saveDraftBtn}
              onClick={handleSaveDraft}
              disabled={isSaving || isUploading}
            >
              {isSaving ? "Saving..." : "Save Draft"}
            </button>
            {currentPage === totalPages && (
              <button
                type="submit"
                className={styles.submitBtn}
                disabled={isUploading || isSaving}
              >
                {isUploading ? "Submitting..." : "Submit"}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleNextPage}
            disabled={currentPage === totalPages}
            className={`${styles.navBtn} ${styles.nextBtn}`}
          >
            Next →
          </button>
        </div>

        {saveMessage && (
          <div className={styles.saveMessage}>
            {saveMessage}
          </div>
        )}

      </form>

    </div>
  );
}




